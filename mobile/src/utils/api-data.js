export const dataOf = (response, fallback = null) => response?.data ?? fallback;
export const listOf = (response) => Array.isArray(response?.data) ? response.data : [];
export const money = (value) => `₨${Number(value || 0).toLocaleString('en-PK')}`;
