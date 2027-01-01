const stream = 'G-5ZHGQKTFLT';

// A production build can also run on localhost or a preview domain.
export function installAnalytics(browser) {
  const {location, document} = browser;
  if (
    location.origin !== 'https://victorstack-ai.github.io' ||
    !location.pathname.startsWith('/agent-blog/') ||
    document.getElementById('blog-google-tag')
  ) {
    return;
  }

  browser.dataLayer ??= [];
  browser.gtag = function gtag() {
    browser.dataLayer.push(arguments);
  };
  browser.gtag('js', new Date());
  browser.gtag('config', stream);

  const tag = document.createElement('script');
  tag.id = 'blog-google-tag';
  tag.async = true;
  tag.src = `https://www.googletagmanager.com/gtag/js?id=${stream}`;
  document.head.append(tag);
}

// The GA4 stream measures history changes. A second page_view would count twice.
export function onRouteDidUpdate({previousLocation}) {
  if (!previousLocation) installAnalytics(window);
}
