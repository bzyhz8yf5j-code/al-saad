// Small pure helpers shared by the message UI and its no-dependency tests.
type ThreadMessage = { publicId: string; conversationPublicId?: string | null };

export function acceptsThreadSnapshot<T extends ThreadMessage>(
  activeId: string,
  requestedId: string,
  currentRevision: number,
  requestedRevision: number,
  page: { conversationPublicId: string; messages: T[] },
): boolean {
  return activeId === requestedId &&
    currentRevision === requestedRevision &&
    page.conversationPublicId === requestedId &&
    Array.isArray(page.messages) &&
    page.messages.every((message) => message.conversationPublicId === requestedId);
}

export function appendThreadMessage<T extends ThreadMessage>(
  current: T[],
  incoming: T,
  conversationId: string,
): T[] {
  if (incoming.conversationPublicId !== conversationId ||
      current.some((message) => message.publicId === incoming.publicId)) return current;
  return [...current, incoming];
}
