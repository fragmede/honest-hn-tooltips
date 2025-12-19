(async function() {
  console.log('[Honest HN] Extension loaded');

  const titleCache = new Map();

  async function fetchOriginalTitle(postId) {
    if (titleCache.has(postId)) {
      return titleCache.get(postId);
    }

    try {
      const url = `https://hacker-news.firebaseio.com/v0/item/${postId}.json`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      const originalTitle = data?.title || null;

      titleCache.set(postId, originalTitle);
      return originalTitle;
    } catch (error) {
      console.error('[Honest HN] Failed to fetch title for post', postId, ':', error);
      titleCache.set(postId, null);
      return null;
    }
  }

  function extractPostIdFromVoteLink(storyRow) {
    const voteLink = storyRow.querySelector('a[href*="vote?id="]');
    if (!voteLink) return null;

    const match = voteLink.href.match(/vote\?id=(\d+)/);
    return match ? match[1] : null;
  }

  function findTitleLink(storyRow) {
    const titleCells = storyRow.querySelectorAll('td.title');

    for (const cell of titleCells) {
      if (cell.querySelector('.rank')) continue;

      const links = cell.querySelectorAll('a');
      for (const link of links) {
        if (link.href.includes('vote?') || link.href.includes('from?site=')) {
          continue;
        }
        return link;
      }
    }
    return null;
  }

  function createTooltip(titleLink, originalTitle) {
    titleLink.classList.add('honest-hn-has-tooltip');
    titleLink.dataset.originalTitle = originalTitle;

    const tooltip = document.createElement('div');
    tooltip.className = 'honest-hn-tooltip';
    tooltip.textContent = `Original: ${originalTitle}`;
    titleLink.parentElement.style.position = 'relative';
    titleLink.parentElement.appendChild(tooltip);

    titleLink.addEventListener('mouseenter', () => {
      tooltip.classList.add('visible');
    });

    titleLink.addEventListener('mouseleave', () => {
      tooltip.classList.remove('visible');
    });
  }

  async function processStories() {
    const storyRows = document.querySelectorAll('tr.athing');

    for (const storyRow of storyRows) {
      const titleLink = findTitleLink(storyRow);
      if (!titleLink || titleLink.classList.contains('honest-hn-has-tooltip')) {
        continue;
      }

      const postId = extractPostIdFromVoteLink(storyRow);
      if (!postId) continue;

      const originalTitle = await fetchOriginalTitle(postId);
      if (originalTitle) {
        createTooltip(titleLink, originalTitle);
      }
    }
  }

  processStories();

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        processStories();
        break;
      }
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
})();
