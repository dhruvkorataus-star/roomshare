export const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

export type AuthUser = {
  id: string;
  email: string;
  name: string;
};

export type AuthResponse = {
  token: string;
  user: AuthUser;
};

export type Photo = {
  id: string;
  url: string;
};

export type UploadedImage = {
  url: string;
  publicId: string;
};

export type Listing = {
  id: string;
  title: string;
  description: string;
  rent: number;
  suburb: string;
  roomType: string;
  community: string | null;
  createdAt: string;
  user: { id: string; name: string };
  photos: Photo[];
};

export type ListingFilters = {
  suburb?: string;
  community?: string;
  maxRent?: string;
};

export async function fetchListings(filters: ListingFilters = {}): Promise<Listing[]> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) query.set(key, value);
  }

  const res = await fetch(`${BASE_URL}/api/listings?${query.toString()}`);
  if (!res.ok) {
    throw new Error('Could not load listings');
  }

  const data = await res.json();
  return data.listings as Listing[];
}

async function postJson<T>(path: string, body: unknown, fallbackError: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error ?? fallbackError);
  }

  return data as T;
}

export function signup(input: { name: string; email: string; password: string }) {
  return postJson<AuthResponse>('/api/auth/signup', input, 'Could not create your account.');
}

export function login(input: { email: string; password: string }) {
  return postJson<AuthResponse>('/api/auth/login', input, 'Could not log you in.');
}

export type NewListing = {
  title: string;
  description: string;
  rent: number;
  suburb: string;
  roomType: string;
  community?: string;
  photos: UploadedImage[];
};

export type ListingEdit = {
  title: string;
  description: string;
  rent: number;
  suburb: string;
  roomType: string;
  community?: string;
};

export async function uploadImage(token: string, file: File): Promise<UploadedImage> {
  const body = new FormData();
  body.append('image', file);

  // No Content-Type header here on purpose: the browser sets it, including the
  // multipart boundary that the server needs to parse the file.
  const res = await fetch(`${BASE_URL}/api/uploads`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error ?? 'Could not upload that image.');
  }

  return data.image as UploadedImage;
}

export async function createListing(token: string, input: NewListing): Promise<Listing> {
  const res = await fetch(`${BASE_URL}/api/listings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error ?? 'Could not publish your listing.');
  }

  return data.listing as Listing;
}

export async function fetchMyListings(token: string): Promise<Listing[]> {
  const data = await authRequest<{ listings: Listing[] }>(
    token,
    '/api/listings/mine',
    'Could not load your listings.',
  );
  return data.listings;
}

export async function fetchListing(id: string): Promise<Listing> {
  const res = await fetch(`${BASE_URL}/api/listings/${id}`);
  if (!res.ok) {
    throw new Error(
      res.status === 404 ? 'That room listing no longer exists.' : 'Could not load this listing.',
    );
  }

  const data = await res.json();
  return data.listing as Listing;
}

export type ChatMessage = {
  id: string;
  body: string;
  createdAt: string;
  senderId: string;
};

export type ConversationSummary = {
  id: string;
  listing: { id: string; title: string; photoUrl: string | null };
  otherUser: { id: string; name: string };
  lastMessage: { body: string; createdAt: string; senderId: string } | null;
  unread: boolean;
  updatedAt: string;
};

export type ConversationDetail = {
  id: string;
  listing: { id: string; title: string };
  otherUser: { id: string; name: string };
  messages: ChatMessage[];
};

async function authRequest<T>(
  token: string,
  path: string,
  fallbackError: string,
  init: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error ?? fallbackError);
  }

  return data as T;
}

export async function startConversation(token: string, listingId: string): Promise<string> {
  const data = await authRequest<{ conversation: { id: string } }>(
    token,
    '/api/conversations',
    'Could not start that conversation.',
    { method: 'POST', body: JSON.stringify({ listingId }) },
  );
  return data.conversation.id;
}

export async function fetchConversations(token: string): Promise<ConversationSummary[]> {
  const data = await authRequest<{ conversations: ConversationSummary[] }>(
    token,
    '/api/conversations',
    'Could not load your messages.',
  );
  return data.conversations;
}

export async function fetchConversation(token: string, id: string): Promise<ConversationDetail> {
  const data = await authRequest<{ conversation: ConversationDetail }>(
    token,
    `/api/conversations/${id}`,
    'Could not load this conversation.',
  );
  return data.conversation;
}

export async function markConversationRead(token: string, id: string): Promise<void> {
  await authRequest<unknown>(token, `/api/conversations/${id}/read`, 'Could not update read status.', {
    method: 'POST',
  });
}

export async function sendMessage(
  token: string,
  conversationId: string,
  body: string,
): Promise<ChatMessage> {
  const data = await authRequest<{ message: ChatMessage }>(
    token,
    `/api/conversations/${conversationId}/messages`,
    'Could not send your message.',
    { method: 'POST', body: JSON.stringify({ body }) },
  );
  return data.message;
}

export async function updateListing(
  token: string,
  id: string,
  input: ListingEdit,
): Promise<Listing> {
  const res = await fetch(`${BASE_URL}/api/listings/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error ?? 'Could not save your changes.');
  }

  return data.listing as Listing;
}

export async function deleteListing(token: string, id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/api/listings/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error ?? 'Could not delete this listing.');
  }
}
