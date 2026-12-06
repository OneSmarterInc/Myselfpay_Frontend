if (!/MySelfPay(?:Android|iOS)\//.test(navigator.userAgent) && 'serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', {scope: '/', updateViaCache: 'none'})
      .catch(() => { /* Website remains usable if storage/workers are unavailable. */ });
  });
}

