(async function() {
  console.log('[Honest HN] Extension loaded');

  const titleCache = new Map();

  async function fetchOriginalTitle(postId) {
    console.log('[Honest HN] fetchOriginalTitle called for postId:', postId);

    if (titleCache.has(postId)) {
      console.log('[Honest HN] Returning cached title for postId:', postId);
      return titleCache.get(postId);
    }

    try {
      const url = `https://news.ycombinator.com/item?id=${postId}`;
      console.log('[Honest HN] Fetching:', url);
      const response = await fetch(url);
      console.log('[Honest HN] Fetch response status:', response.status, response.ok);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const html = await response.text();
      console.log('[Honest HN] Got HTML, length:', html.length);

      const doc = new DOMParser().parseFromString(html, 'text/html');
      const titleElement = doc.querySelector('.titleline');
      console.log('[Honest HN] titleElement found:', !!titleElement, titleElement?.outerHTML?.substring(0, 200));

      const originalTitle = titleElement?.firstChild?.textContent?.trim() || null;
      console.log('[Honest HN] Extracted originalTitle:', originalTitle);

      titleCache.set(postId, originalTitle);
      return originalTitle;
    } catch (error) {
      console.error('[Honest HN] Failed to fetch original title for post', postId, ':', error);
      titleCache.set(postId, null);
      return null;
    }
  }

  function extractPostId(link) {
    console.log('[Honest HN] extractPostId called with href:', link.href);
    const match = link.href.match(/item\?id=(\d+)/);
    const postId = match ? match[1] : null;
    console.log('[Honest HN] Extracted postId:', postId);
    return postId;
  }

  function findCommentsLink(storyRow) {
    console.log('[Honest HN] findCommentsLink called for row:', storyRow.id || storyRow.className);

    const nextRow = storyRow.nextElementSibling;
    console.log('[Honest HN] nextRow:', !!nextRow, nextRow?.className);
    if (!nextRow) return null;

    const subtextCell = nextRow.querySelector('.subtext');
    console.log('[Honest HN] subtextCell:', !!subtextCell, subtextCell?.innerHTML?.substring(0, 100));
    if (!subtextCell) return null;

    const links = subtextCell.querySelectorAll('a[href*="item?id="]');
    console.log('[Honest HN] Found links with item?id=:', links.length);

    for (const link of links) {
      console.log('[Honest HN] Checking link:', link.href, 'text:', link.textContent);
      if (link.textContent.includes('comment') || link.textContent.includes('discuss')) {
        console.log('[Honest HN] Found comments link:', link.href);
        return link;
      }
    }
    const fallbackLink = links[links.length - 1] || null;
    console.log('[Honest HN] Using fallback link:', fallbackLink?.href);
    return fallbackLink;
  }

  function createTooltip(titleLink, originalTitle) {
    console.log('[Honest HN] createTooltip called for:', titleLink.textContent, 'original:', originalTitle);

    titleLink.classList.add('honest-hn-has-tooltip');
    titleLink.dataset.originalTitle = originalTitle;

    const tooltip = document.createElement('div');
    tooltip.className = 'honest-hn-tooltip';
    tooltip.textContent = `Original: ${originalTitle}`;
    titleLink.parentElement.style.position = 'relative';
    titleLink.parentElement.appendChild(tooltip);
    console.log('[Honest HN] Tooltip created and appended');

    titleLink.addEventListener('mouseenter', () => {
      console.log('[Honest HN] mouseenter - showing tooltip');
      tooltip.classList.add('visible');
    });

    titleLink.addEventListener('mouseleave', () => {
      console.log('[Honest HN] mouseleave - hiding tooltip');
      tooltip.classList.remove('visible');
    });
  }

  async function processStories() {
    console.log('[Honest HN] processStories called');

    const storyRows = document.querySelectorAll('tr.athing');
    console.log('[Honest HN] Found storyRows:', storyRows.length);

    for (const storyRow of storyRows) {
      console.log('[Honest HN] Processing storyRow:', storyRow.id);
      console.log('[Honest HN] storyRow innerHTML:', storyRow.innerHTML.substring(0, 500));

      const titleLink = storyRow.querySelector('.titleline');
      console.log('[Honest HN] titleLink (.titleline):', !!titleLink, titleLink?.textContent?.substring(0, 50));

      // Try alternative selectors
      const titleTd = storyRow.querySelector('td.title');
      console.log('[Honest HN] td.title:', !!titleTd, titleTd?.innerHTML?.substring(0, 200));

      const anyLink = storyRow.querySelector('a');
      console.log('[Honest HN] first <a>:', !!anyLink, anyLink?.href, anyLink?.textContent?.substring(0, 50));

      if (!titleLink || titleLink.classList.contains('honest-hn-has-tooltip')) {
        console.log('[Honest HN] Skipping - no titleLink or already has tooltip');
        continue;
      }

      const commentsLink = findCommentsLink(storyRow);
      if (!commentsLink) {
        console.log('[Honest HN] Skipping - no commentsLink found');
        continue;
      }

      const postId = extractPostId(commentsLink);
      if (!postId) {
        console.log('[Honest HN] Skipping - no postId extracted');
        continue;
      }

      const originalTitle = await fetchOriginalTitle(postId);
      console.log('[Honest HN] Got originalTitle:', originalTitle);

      if (originalTitle) {
        createTooltip(titleLink, originalTitle);
      } else {
        console.log('[Honest HN] Skipping tooltip - no originalTitle');
      }
    }

    console.log('[Honest HN] processStories completed');
  }

  console.log('[Honest HN] Starting processStories...');
  processStories();

  const observer = new MutationObserver((mutations) => {
    console.log('[Honest HN] MutationObserver triggered');
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        processStories();
        break;
      }
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
  console.log('[Honest HN] MutationObserver started');
})();
