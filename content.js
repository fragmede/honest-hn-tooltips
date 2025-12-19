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
      const url = `https://hacker-news.firebaseio.com/v0/item/${postId}.json`;
      console.log('[Honest HN] Fetching:', url);
      const response = await fetch(url);
      console.log('[Honest HN] Fetch response status:', response.status, response.ok);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      console.log('[Honest HN] Got API response:', data);

      const originalTitle = data?.title || null;
      console.log('[Honest HN] Extracted originalTitle:', originalTitle);

      titleCache.set(postId, originalTitle);
      return originalTitle;
    } catch (error) {
      console.error('[Honest HN] Failed to fetch original title for post', postId, ':', error);
      titleCache.set(postId, null);
      return null;
    }
  }

  function extractPostIdFromVoteLink(storyRow) {
    // Vote link has format: vote?id=46324543&how=up&goto=news
    const voteLink = storyRow.querySelector('a[href*="vote?id="]');
    console.log('[Honest HN] voteLink:', voteLink?.href);
    if (!voteLink) return null;

    const match = voteLink.href.match(/vote\?id=(\d+)/);
    const postId = match ? match[1] : null;
    console.log('[Honest HN] Extracted postId from vote link:', postId);
    return postId;
  }

  function findTitleLink(storyRow) {
    // There are multiple td.title cells - we want the one with the story link (not the rank)
    const titleCells = storyRow.querySelectorAll('td.title');
    console.log('[Honest HN] Found td.title cells:', titleCells.length);

    for (const cell of titleCells) {
      // Skip the cell that just contains the rank
      if (cell.querySelector('.rank')) {
        console.log('[Honest HN] Skipping rank cell');
        continue;
      }

      // Find the first <a> that's not a vote link or site link
      const links = cell.querySelectorAll('a');
      for (const link of links) {
        // Skip vote links and "from" site links
        if (link.href.includes('vote?') || link.href.includes('from?site=')) {
          continue;
        }
        console.log('[Honest HN] Found title link:', link.href, link.textContent.substring(0, 50));
        return link;
      }
    }
    return null;
  }

  function createTooltip(titleLink, originalTitle) {
    console.log('[Honest HN] createTooltip called for:', titleLink.textContent.substring(0, 30), 'original:', originalTitle);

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
      console.log('[Honest HN] Processing storyRow');

      const titleLink = findTitleLink(storyRow);
      if (!titleLink) {
        console.log('[Honest HN] Skipping - no titleLink found');
        continue;
      }

      if (titleLink.classList.contains('honest-hn-has-tooltip')) {
        console.log('[Honest HN] Skipping - already has tooltip');
        continue;
      }

      const postId = extractPostIdFromVoteLink(storyRow);
      if (!postId) {
        console.log('[Honest HN] Skipping - no postId found');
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
