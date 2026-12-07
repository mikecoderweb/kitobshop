import '@testing-library/jest-dom';

// jsdom'da yo'q bo'lgan brauzer API'lari
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  });
}
window.scrollTo = jest.fn();

// Har testdan oldin toza holat
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.style.fontSize = '';
  document.body.style.overflow = '';
});
