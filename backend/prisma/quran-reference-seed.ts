import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PrismaClient } from '../generated/prisma/client';

const UTHMANI_FILE = 'tanzil-uthmani-v1.1.xml.gz.b64';
const METADATA_FILE = 'tanzil-quran-metadata-v1.0.xml.gz.b64';
const UTHMANI_SHA256 = '8c5aeae20363a98f6963720d29fce040ca8b56a8e75f8b564c257fce7f6d0417';
const METADATA_SHA256 = '8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a';
const EXPECTED_SURAHS = 114;
const EXPECTED_AYAHS = 6236;
const EXPECTED_JUZS = 30;
const EXPECTED_QUARTERS = 240;
const EXPECTED_PAGES = 604;
const EXPECTED_SAJDAHS = 15;

type Attributes = Record<string, string>;
type Boundary = { index: number; surah: number; ayah: number; global: number };

type ReferenceAyah = {
  surahNumber: number;
  ayahNumber: number;
  globalNumber: number;
  uthmaniText: string;
  simpleText: null;
  textHash: string;
  juzNumber: number;
  hizbNumber: number;
  pageNumber: number;
  sajdahType: string | null;
};

type ReferenceData = {
  surahs: Array<{
    surahNumber: number;
    nameAr: string;
    nameEn: string;
    revelationPlace: string;
    versesCount: number;
    revelationOrder: number;
    hasBismillah: boolean;
  }>;
  ayahs: ReferenceAyah[];
  juzs: Array<{ juzNumber: number; startSurahNumber: number; startAyahNumber: number }>;
  hizbs: Array<{ hizbNumber: number; juzNumber: number }>;
  pages: Array<{
    pageNumber: number;
    startSurahNumber: number;
    startAyahNumber: number;
    endSurahNumber: number;
    endAyahNumber: number;
  }>;
};

function sha256(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex');
}

function decodeXml(value: string): string {
  const namedEntities: Record<string, string> = {
    amp: '&',
    quot: '"',
    apos: "'",
    lt: '<',
    gt: '>',
  };
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt);/gi, (_, entity: string) => {
    if (entity.toLowerCase().startsWith('#x')) {
      return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    }
    if (entity.startsWith('#')) return String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    return namedEntities[entity.toLowerCase()] ?? _;
  });
}

function attributes(value: string): Attributes {
  const result: Attributes = {};
  for (const match of value.matchAll(/([:\w-]+)="([^"]*)"/g)) {
    result[match[1]] = decodeXml(match[2]);
  }
  return result;
}

function elements(xml: string, tag: string): Attributes[] {
  return [...xml.matchAll(new RegExp(`<${tag}\\b([^>]*)\\/>`, 'g'))].map((match) => attributes(match[1]));
}

function requiredNumber(value: string | undefined, label: string): number {
  const number = Number(value);
  if (!Number.isInteger(number)) throw new Error(`Invalid ${label}`);
  return number;
}

function readSource(filename: string, expectedHash: string): string {
  const base64 = readFileSync(join(__dirname, 'data', filename), 'utf8').trim();
  const source = gunzipSync(Buffer.from(base64, 'base64'));
  const actualHash = sha256(source);
  if (actualHash !== expectedHash) {
    throw new Error(`${filename} failed SHA-256 verification: ${actualHash}`);
  }
  return source.toString('utf8');
}

function parseReference(): ReferenceData {
  const uthmaniXml = readSource(UTHMANI_FILE, UTHMANI_SHA256);
  const metadataXml = readSource(METADATA_FILE, METADATA_SHA256);
  const metadataSurahs = elements(metadataXml.match(/<suras\b[\s\S]*?<\/suras>/)?.[0] ?? '', 'sura');
  const surahs = metadataSurahs.map((item) => ({
    surahNumber: requiredNumber(item.index, 'surah index'),
    nameAr: item.name,
    nameEn: item.tname,
    revelationPlace: item.type,
    versesCount: requiredNumber(item.ayas, 'surah verse count'),
    revelationOrder: requiredNumber(item.order, 'revelation order'),
    hasBismillah: item.index !== '9',
  }));

  const starts = new Map(surahs.map((surah, index) => [surah.surahNumber, index === 0 ? 0 : surahs.slice(0, index).reduce((sum, current) => sum + current.versesCount, 0)]));
  const globalFor = (surah: number, ayah: number) => {
    const start = starts.get(surah);
    if (start === undefined || ayah < 1) throw new Error(`Invalid Quran coordinate ${surah}:${ayah}`);
    return start + ayah;
  };

  const boundaries = (tag: string): Boundary[] => elements(metadataXml, tag).map((item) => ({
    index: requiredNumber(item.index, `${tag} index`),
    surah: requiredNumber(item.sura, `${tag} surah`),
    ayah: requiredNumber(item.aya, `${tag} ayah`),
    global: globalFor(requiredNumber(item.sura, `${tag} surah`), requiredNumber(item.aya, `${tag} ayah`)),
  }));
  const juzBoundaries = boundaries('juz');
  const quarterBoundaries = boundaries('quarter');
  const pageBoundaries = boundaries('page');
  const sajdahs = new Map(elements(metadataXml, 'sajda').map((item) => [`${item.sura}:${item.aya}`, item.type]));

  const rawAyahs: Array<{ surahNumber: number; ayahNumber: number; uthmaniText: string }> = [];
  for (const surahMatch of uthmaniXml.matchAll(/<sura\b([^>]*)>([\s\S]*?)<\/sura>/g)) {
    const surahNumber = requiredNumber(attributes(surahMatch[1]).index, 'text surah index');
    for (const item of elements(surahMatch[2], 'aya')) {
      rawAyahs.push({
        surahNumber,
        ayahNumber: requiredNumber(item.index, 'text ayah index'),
        uthmaniText: item.text,
      });
    }
  }

  if (surahs.length !== EXPECTED_SURAHS || rawAyahs.length !== EXPECTED_AYAHS) {
    throw new Error(`Quran source count mismatch: ${surahs.length} surahs, ${rawAyahs.length} ayahs`);
  }
  if (juzBoundaries.length !== EXPECTED_JUZS || quarterBoundaries.length !== EXPECTED_QUARTERS || pageBoundaries.length !== EXPECTED_PAGES || sajdahs.size !== EXPECTED_SAJDAHS) {
    throw new Error('Quran metadata boundary count mismatch');
  }

  for (const surah of surahs) {
    const count = rawAyahs.filter((ayah) => ayah.surahNumber === surah.surahNumber).length;
    if (count !== surah.versesCount) throw new Error(`Surah ${surah.surahNumber} verse count mismatch`);
  }

  let juzCursor = 0;
  let quarterCursor = 0;
  let pageCursor = 0;
  const ayahs = rawAyahs.map((ayah): ReferenceAyah => {
    const globalNumber = globalFor(ayah.surahNumber, ayah.ayahNumber);
    while (juzCursor + 1 < juzBoundaries.length && juzBoundaries[juzCursor + 1].global <= globalNumber) juzCursor += 1;
    while (quarterCursor + 1 < quarterBoundaries.length && quarterBoundaries[quarterCursor + 1].global <= globalNumber) quarterCursor += 1;
    while (pageCursor + 1 < pageBoundaries.length && pageBoundaries[pageCursor + 1].global <= globalNumber) pageCursor += 1;
    return {
      surahNumber: ayah.surahNumber,
      ayahNumber: ayah.ayahNumber,
      globalNumber,
      uthmaniText: ayah.uthmaniText,
      simpleText: null,
      textHash: sha256(ayah.uthmaniText),
      juzNumber: juzBoundaries[juzCursor].index,
      hizbNumber: Math.ceil(quarterBoundaries[quarterCursor].index / 4),
      pageNumber: pageBoundaries[pageCursor].index,
      sajdahType: sajdahs.get(`${ayah.surahNumber}:${ayah.ayahNumber}`) ?? null,
    };
  });

  const byGlobal = new Map(ayahs.map((ayah) => [ayah.globalNumber, ayah]));
  const pages = pageBoundaries.map((page, index) => {
    const end = byGlobal.get(index + 1 < pageBoundaries.length ? pageBoundaries[index + 1].global - 1 : EXPECTED_AYAHS);
    if (!end) throw new Error(`Invalid end coordinate for page ${page.index}`);
    return {
      pageNumber: page.index,
      startSurahNumber: page.surah,
      startAyahNumber: page.ayah,
      endSurahNumber: end.surahNumber,
      endAyahNumber: end.ayahNumber,
    };
  });

  return {
    surahs,
    ayahs,
    juzs: juzBoundaries.map((juz) => ({ juzNumber: juz.index, startSurahNumber: juz.surah, startAyahNumber: juz.ayah })),
    hizbs: Array.from({ length: 60 }, (_, index) => ({ hizbNumber: index + 1, juzNumber: Math.ceil((index + 1) / 2) })),
    pages,
  };
}

async function verifyStoredReference(prisma: PrismaClient, reference: ReferenceData): Promise<void> {
  const storedAyahs = await prisma.quranAyah.findMany({
    orderBy: { globalNumber: 'asc' },
    select: { surahNumber: true, ayahNumber: true, globalNumber: true, uthmaniText: true, textHash: true, juzNumber: true, hizbNumber: true, pageNumber: true, sajdahType: true },
  });
  if (storedAyahs.length !== reference.ayahs.length) throw new Error('Stored Quran ayah count mismatch');
  storedAyahs.forEach((stored, index) => {
    const expected = reference.ayahs[index];
    if (stored.surahNumber !== expected.surahNumber || stored.ayahNumber !== expected.ayahNumber || stored.globalNumber !== expected.globalNumber || stored.uthmaniText !== expected.uthmaniText || stored.textHash !== expected.textHash || sha256(stored.uthmaniText) !== expected.textHash || stored.juzNumber !== expected.juzNumber || stored.hizbNumber !== expected.hizbNumber || stored.pageNumber !== expected.pageNumber || stored.sajdahType !== expected.sajdahType) {
      throw new Error(`Stored Quran verification failed at ${expected.surahNumber}:${expected.ayahNumber}`);
    }
  });
}

export async function seedQuranReference(prisma: PrismaClient): Promise<void> {
  const reference = parseReference();
  const [surahCount, ayahCount, juzCount, hizbCount, pageCount] = await Promise.all([
    prisma.quranSurah.count(), prisma.quranAyah.count(), prisma.quranJuz.count(), prisma.quranHizb.count(), prisma.quranPage.count(),
  ]);
  const counts = [surahCount, ayahCount, juzCount, hizbCount, pageCount];
  const expected = [EXPECTED_SURAHS, EXPECTED_AYAHS, EXPECTED_JUZS, 60, EXPECTED_PAGES];
  if (counts.every((count) => count === 0)) {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe("SELECT set_config('app.allow_quran_reference_write', 'on', true)");
      await tx.quranSurah.createMany({ data: reference.surahs });
      await tx.quranJuz.createMany({ data: reference.juzs });
      await tx.quranHizb.createMany({ data: reference.hizbs });
      await tx.quranPage.createMany({ data: reference.pages });
      for (let index = 0; index < reference.ayahs.length; index += 500) {
        await tx.quranAyah.createMany({ data: reference.ayahs.slice(index, index + 500) });
      }
    }, { timeout: 120_000 });
    console.info(`Quran reference imported: ${EXPECTED_SURAHS} surahs, ${EXPECTED_AYAHS} ayahs`);
  } else if (!counts.every((count, index) => count === expected[index])) {
    throw new Error(`Partial Quran reference data detected: ${counts.join('/')}`);
  }
  await verifyStoredReference(prisma, reference);
  console.info('Quran reference SHA-256 and coordinates verified');
}
