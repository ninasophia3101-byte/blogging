async function request(path, options = {}) {
  const res = await fetch(`/api/admin${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  getSession: () => request('/auth/session'),
  login: (pin) => request('/auth/login', { method: 'POST', body: JSON.stringify({ pin }) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  changePin: (currentPin, newPin) =>
    request('/auth/change-pin', { method: 'POST', body: JSON.stringify({ currentPin, newPin }) }),

  getOverview: () => request('/overview'),

  getStores: () => request('/stores'),
  createStore: (payload) => request('/stores', { method: 'POST', body: JSON.stringify(payload) }),
  updateStore: (id, payload) => request(`/stores/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteStore: (id) => request(`/stores/${id}`, { method: 'DELETE' }),

  getArticles: () => request('/articles'),
  createArticle: (payload) => request('/articles', { method: 'POST', body: JSON.stringify(payload) }),
  updateArticle: (id, payload) => request(`/articles/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteArticle: (id) => request(`/articles/${id}`, { method: 'DELETE' }),

  getLinks: () => request('/links'),
  createLink: (payload) => request('/links', { method: 'POST', body: JSON.stringify(payload) }),
  updateLink: (id, payload) => request(`/links/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteLink: (id) => request(`/links/${id}`, { method: 'DELETE' }),
  getClicks: () => request('/clicks'),

  getPages: () => request('/pages'),
  createPage: (payload) => request('/pages', { method: 'POST', body: JSON.stringify(payload) }),
  updatePage: (id, payload) => request(`/pages/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deletePage: (id) => request(`/pages/${id}`, { method: 'DELETE' }),

  getSettings: () => request('/settings'),
  saveSiteSettings: (payload) => request('/settings/site', { method: 'PUT', body: JSON.stringify(payload) }),
  saveMenus: (payload) => request('/settings/menus', { method: 'PUT', body: JSON.stringify(payload) }),

  getMessages: () => request('/messages'),
  markMessageRead: (id, is_read) => request(`/messages/${id}`, { method: 'PATCH', body: JSON.stringify({ is_read }) }),
  deleteMessage: (id) => request(`/messages/${id}`, { method: 'DELETE' }),

  getSubscribers: () => request('/subscribers'),
  deleteSubscriber: (id) => request(`/subscribers/${id}`, { method: 'DELETE' }),

  getComments: () => request('/comments'),
  updateComment: (id, payload) => request(`/comments/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteComment: (id) => request(`/comments/${id}`, { method: 'DELETE' }),

  getMedia: () => request('/media'),
  uploadMedia: (filename, dataUrl) => request('/media', { method: 'POST', body: JSON.stringify({ filename, dataUrl }) }),
  deleteMedia: (filename) => request(`/media/${encodeURIComponent(filename)}`, { method: 'DELETE' })
};

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
