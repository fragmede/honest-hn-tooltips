(async function() {
  const titleCache = new Map();

  async function fetchOriginalTitle(postId) {
    if (titleCache.has(postId)) {
      return titleCache.get(postId);
    }

    try {
      const response = await fetch(`https://news.ycombinator.com/item?id=${postId}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const titleElement = doc.querySelector('.titleline');
      const originalTitle = titleElement?.firstChild?.textContent?.trim() || null;
      titleCache.set(postId, originalTitle);
      return originalTitle;
    } catch (error) {
      console.error(`Failed to fetch original title for post ${postId}:`, error);
      titleCache.set(postId, null);
      return null;
    }
  }

  function extractPostId(link) {
    const match = link.href.match(/item\?id=(\d+)/);
    return match ? match[1] : null;
  }

  function findCommentsLink(storyRow) {
    const nextRow = storyRow.nextElementSibling;
    if (!nextRow) return null;

    const subtextCell = nextRow.querySelector('.subtext');
    if (!subtextCell) return null;

    const links = subtextCell.querySelectorAll('a[href*="item?id="]');
    for (const link of links) {
      if (link.textContent.includes('comment') || link.textContent.includes('discuss')) {
        return link;
      }
    }
    return links[links.length - 1] || null;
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
      const titleLink = storyRow.querySelector('.titleline');
      if (!titleLink || titleLink.classList.contains('honest-hn-has-tooltip')) {
        continue;
      }

      const commentsLink = findCommentsLink(storyRow);
      if (!commentsLink) continue;

      const postId = extractPostId(commentsLink);
      if (!postId) continue;

      const originalTitle = await fetchOriginalTitle(postId);
      if (originalTitle && originalTitle !== titleLink.textContent.trim()) {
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
