import { randomUUID } from 'node:crypto';

const baseUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3000/api/v1';

function assert(condition, message, context) {
  if (condition) return;
  console.error(message);
  if (context !== undefined) console.error(context);
  process.exit(1);
}

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'content-type': 'application/json',
      ...(options.headers ?? {}),
    },
  });
  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = text;
  }
  return { response, body };
}

function bearer(token) {
  return { authorization: `Bearer ${token}` };
}

async function register(label, suffix) {
  const registration = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: `${label}-${suffix}@example.com`,
      password: `Saad-${suffix}-${label}-Secure!`,
      fullName: `مستخدم ${label}`,
      gender: 'MALE',
      birthDate: '1991-01-01',
      countryCode: 'IQ',
      city: 'Baghdad',
    }),
  });
  assert(registration.response.status === 201, `${label} registration failed`, registration);
  const accessToken = registration.body?.data?.accessToken;
  assert(accessToken, `${label} access token is missing`, registration.body);
  const me = await request('/auth/me', { headers: bearer(accessToken) });
  assert(me.response.status === 200, `${label} identity lookup failed`, me);
  const publicId = me.body?.data?.publicId;
  assert(publicId, `${label} public id is missing`, me.body);
  return { accessToken, publicId };
}

const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
const alice = await register('alice', suffix);
const bob = await register('bob', suffix);
const carol = await register('carol', suffix);

const openConversation = await request(`/conversations/direct/${bob.publicId}`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
});
assert(openConversation.response.status === 201, 'Direct conversation creation failed', openConversation);
const conversationPublicId = openConversation.body?.data?.publicId;
assert(conversationPublicId, 'Conversation public id is missing', openConversation.body);

const reopenConversation = await request(`/conversations/direct/${bob.publicId}`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
});
assert(reopenConversation.response.status === 201, 'Direct conversation reopen failed', reopenConversation);
assert(reopenConversation.body?.data?.publicId === conversationPublicId, 'Duplicate conversation was created for the same pair', reopenConversation.body);

const blankMessage = await request(`/conversations/${conversationPublicId}/messages`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: JSON.stringify({ body: '   ' }),
});
assert(blankMessage.response.status === 400, 'Blank direct message was accepted', blankMessage);

const sentMessage = await request(`/conversations/${conversationPublicId}/messages`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: JSON.stringify({ body: 'السلام عليكم من اختبار السعد' }),
});
assert(sentMessage.response.status === 201, 'Direct message send failed', sentMessage);
const messagePublicId = sentMessage.body?.data?.publicId;
assert(messagePublicId, 'Message public id is missing', sentMessage.body);

const bobConversations = await request('/conversations', {
  headers: bearer(bob.accessToken),
});
assert(bobConversations.response.status === 200, 'Conversation listing failed', bobConversations);
const bobConversation = bobConversations.body?.data?.results?.find(
  (item) => item.publicId === conversationPublicId,
);
assert(bobConversation, 'Conversation is missing from recipient inbox', bobConversations.body);
assert(bobConversation.unreadCount === 1, 'Unread direct-message count is incorrect', bobConversation);
assert(bobConversation.lastMessage?.body === 'السلام عليكم من اختبار السعد', 'Last message preview is incorrect', bobConversation);

const bobMessages = await request(`/conversations/${conversationPublicId}/messages`, {
  headers: bearer(bob.accessToken),
});
assert(bobMessages.response.status === 200, 'Message history read failed', bobMessages);
assert(bobMessages.body?.data?.messages?.some((item) => item.publicId === messagePublicId && item.body === 'السلام عليكم من اختبار السعد'), 'Persisted direct message is missing', bobMessages.body);

const markRead = await request(`/conversations/${conversationPublicId}/read`, {
  method: 'PATCH',
  headers: bearer(bob.accessToken),
});
assert(markRead.response.status === 200, 'Mark-read operation failed', markRead);
assert(markRead.body?.data?.markedRead === 1, 'Mark-read count is incorrect', markRead.body);

const recipientDelete = await request(`/conversations/${conversationPublicId}/messages/${messagePublicId}`, {
  method: 'DELETE',
  headers: bearer(bob.accessToken),
});
assert(recipientDelete.response.status === 404, 'Recipient deleted another user message', recipientDelete);

const senderDelete = await request(`/conversations/${conversationPublicId}/messages/${messagePublicId}`, {
  method: 'DELETE',
  headers: bearer(alice.accessToken),
});
assert(senderDelete.response.status === 200, 'Sender message deletion failed', senderDelete);

const deletedHistory = await request(`/conversations/${conversationPublicId}/messages`, {
  headers: bearer(bob.accessToken),
});
const deletedMessage = deletedHistory.body?.data?.messages?.find(
  (item) => item.publicId === messagePublicId,
);
assert(deletedHistory.response.status === 200, 'Deleted message history read failed', deletedHistory);
assert(deletedMessage?.isDeleted === true && deletedMessage?.body === null, 'Deleted message content leaked', deletedMessage);

const blockBob = await request(`/users/me/blocks/${bob.publicId}`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: JSON.stringify({ reason: 'messaging gate test' }),
});
assert(blockBob.response.status === 201, 'Blocking before message restriction failed', blockBob);

const blockedSend = await request(`/conversations/${conversationPublicId}/messages`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: JSON.stringify({ body: 'يجب رفض هذه الرسالة' }),
});
assert(blockedSend.response.status === 403, 'Blocked direct message was persisted', blockedSend);

const historyWhileBlocked = await request(`/conversations/${conversationPublicId}/messages`, {
  headers: bearer(bob.accessToken),
});
assert(historyWhileBlocked.response.status === 200, 'Existing message history disappeared after block', historyWhileBlocked);

const unblockBob = await request(`/users/me/blocks/${bob.publicId}`, {
  method: 'DELETE',
  headers: bearer(alice.accessToken),
});
assert(unblockBob.response.status === 200, 'Unblock before group test failed', unblockBob);

const createGroup = await request('/groups', {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: JSON.stringify({
    name: `مجموعة السعد ${suffix}`,
    description: 'مجموعة اختبار لدورة الدعوات.',
    kind: 'QURAN_MEMORIZATION',
    audience: 'MEN',
    joinMode: 'INVITE_ONLY',
    capacity: 30,
  }),
});
assert(createGroup.response.status === 201, 'Member group creation failed', createGroup);
const groupPublicId = createGroup.body?.data?.publicId;
assert(groupPublicId, 'Group public id is missing', createGroup.body);

const inviteBob = await request(`/groups/${groupPublicId}/invitations/${bob.publicId}`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: JSON.stringify({ message: 'حياك الله في المجموعة' }),
});
assert(inviteBob.response.status === 201, 'Group invitation send failed', inviteBob);
const bobInvitationPublicId = inviteBob.body?.data?.publicId;
assert(bobInvitationPublicId, 'Group invitation public id is missing', inviteBob.body);

const refreshBobInvitation = await request(`/groups/${groupPublicId}/invitations/${bob.publicId}`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: JSON.stringify({ message: 'تجديد الدعوة' }),
});
assert(refreshBobInvitation.response.status === 201, 'Pending invitation refresh failed', refreshBobInvitation);
assert(refreshBobInvitation.body?.data?.publicId === bobInvitationPublicId, 'Duplicate pending invitation was created', refreshBobInvitation.body);

const bobInvitations = await request('/group-invitations', {
  headers: bearer(bob.accessToken),
});
assert(bobInvitations.response.status === 200, 'Incoming invitation listing failed', bobInvitations);
assert(bobInvitations.body?.data?.some((item) => item.publicId === bobInvitationPublicId), 'Incoming invitation is missing', bobInvitations.body);

const acceptBob = await request(`/group-invitations/${bobInvitationPublicId}/accept`, {
  method: 'POST',
  headers: bearer(bob.accessToken),
});
assert(acceptBob.response.status === 201, 'Group invitation acceptance failed', acceptBob);
assert(acceptBob.body?.data?.accepted === true, 'Invitation acceptance response is incorrect', acceptBob.body);

const groupDetail = await request(`/groups/${groupPublicId}`, {
  headers: bearer(bob.accessToken),
});
assert(groupDetail.response.status === 200, 'Joined group detail failed', groupDetail);
assert(groupDetail.body?.data?.members?.length === 2, 'Accepted member was not persisted in group', groupDetail.body);

const memberCannotInvite = await request(`/groups/${groupPublicId}/invitations/${carol.publicId}`, {
  method: 'POST',
  headers: bearer(bob.accessToken),
  body: JSON.stringify({}),
});
assert(memberCannotInvite.response.status === 403, 'Regular member invited another user', memberCannotInvite);

const disableCarolInvites = await request('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(carol.accessToken),
  body: JSON.stringify({ allowGroupInvites: false }),
});
assert(disableCarolInvites.response.status === 200, 'Disabling group invites failed', disableCarolInvites);

const privacyBlockedInvite = await request(`/groups/${groupPublicId}/invitations/${carol.publicId}`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: JSON.stringify({}),
});
assert(privacyBlockedInvite.response.status === 403, 'Disabled group invitation preference was ignored', privacyBlockedInvite);

const enableCarolInvites = await request('/users/me/privacy', {
  method: 'PATCH',
  headers: bearer(carol.accessToken),
  body: JSON.stringify({ allowGroupInvites: true }),
});
assert(enableCarolInvites.response.status === 200, 'Re-enabling group invites failed', enableCarolInvites);

const inviteCarol = await request(`/groups/${groupPublicId}/invitations/${carol.publicId}`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: JSON.stringify({ message: 'دعوة للاختبار' }),
});
assert(inviteCarol.response.status === 201, 'Carol group invitation failed', inviteCarol);
const carolInvitationPublicId = inviteCarol.body?.data?.publicId;
assert(carolInvitationPublicId, 'Carol invitation public id is missing', inviteCarol.body);

const declineCarol = await request(`/group-invitations/${carolInvitationPublicId}/decline`, {
  method: 'POST',
  headers: bearer(carol.accessToken),
});
assert(declineCarol.response.status === 201, 'Group invitation decline failed', declineCarol);
assert(declineCarol.body?.data?.declined === true, 'Invitation decline response is incorrect', declineCarol.body);

const secondCarolInvite = await request(`/groups/${groupPublicId}/invitations/${carol.publicId}`, {
  method: 'POST',
  headers: bearer(alice.accessToken),
  body: JSON.stringify({}),
});
assert(secondCarolInvite.response.status === 201, 'Second group invitation failed', secondCarolInvite);
const secondCarolInvitationPublicId = secondCarolInvite.body?.data?.publicId;
assert(secondCarolInvitationPublicId && secondCarolInvitationPublicId !== carolInvitationPublicId, 'Declined invitation was incorrectly reused', secondCarolInvite.body);

const cancelCarol = await request(`/groups/${groupPublicId}/invitations/${secondCarolInvitationPublicId}`, {
  method: 'DELETE',
  headers: bearer(alice.accessToken),
});
assert(cancelCarol.response.status === 200, 'Group invitation cancellation failed', cancelCarol);
assert(cancelCarol.body?.data?.cancelled === true, 'Invitation cancellation response is incorrect', cancelCarol.body);

const aliceGroups = await request('/groups', {
  headers: bearer(alice.accessToken),
});
assert(aliceGroups.response.status === 200, 'Group listing failed', aliceGroups);
assert(aliceGroups.body?.data?.some((item) => item.publicId === groupPublicId && item.memberCount === 2), 'Persisted group is missing or member count is incorrect', aliceGroups.body);

console.log('Al-Saad persisted messaging and group invitation smoke test passed.');
