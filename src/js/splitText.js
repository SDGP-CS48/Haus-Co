/**
 * splitText.js
 * Lightweight, accessible SplitText-style utility that splits headlines into
 * masked words (or characters) while preserving inline <em> emphasis and screen-reader semantics.
 */

export function splitElement(element, { mode = 'words' } = {}) {
  if (!element) return { targets: [], revert: () => {} };

  const originalHTML = element.innerHTML;
  const plainText = element.textContent?.trim() || '';

  // Keep accessible plain-text label so screen readers read naturally without fragmented spans
  if (plainText && !element.getAttribute('aria-label')) {
    element.setAttribute('aria-label', plainText);
  }

  const targets = [];

  function processNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || '';
      const fragment = document.createDocumentFragment();

      if (mode === 'chars') {
        const words = text.split(/(\s+)/);
        words.forEach((segment) => {
          if (!segment) return;
          if (/^\s+$/.test(segment)) {
            fragment.appendChild(document.createTextNode(segment));
          } else {
            const wordWrap = document.createElement('span');
            wordWrap.style.display = 'inline-block';
            wordWrap.style.whiteSpace = 'nowrap';
            wordWrap.setAttribute('aria-hidden', 'true');

            Array.from(segment).forEach((ch) => {
              const mask = document.createElement('span');
              mask.className = 'split-line-wrap';
              const inner = document.createElement('span');
              inner.className = 'split-word';
              inner.textContent = ch;
              mask.appendChild(inner);
              wordWrap.appendChild(mask);
              targets.push(inner);
            });
            fragment.appendChild(wordWrap);
          }
        });
      } else {
        const tokens = text.split(/(\s+)/);
        tokens.forEach((token) => {
          if (!token) return;
          if (/^\s+$/.test(token)) {
            fragment.appendChild(document.createTextNode(token));
          } else {
            const mask = document.createElement('span');
            mask.className = 'split-line-wrap';
            mask.setAttribute('aria-hidden', 'true');
            const inner = document.createElement('span');
            inner.className = 'split-word';
            inner.textContent = token;
            mask.appendChild(inner);
            fragment.appendChild(mask);
            targets.push(inner);
          }
        });
      }

      return fragment;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const clone = node.cloneNode(false);
      clone.setAttribute('aria-hidden', 'true');
      Array.from(node.childNodes).forEach((child) => {
        clone.appendChild(processNode(child));
      });
      return clone;
    }

    return document.createTextNode('');
  }

  const rebuilt = document.createDocumentFragment();
  Array.from(element.childNodes).forEach((child) => {
    rebuilt.appendChild(processNode(child));
  });

  element.innerHTML = '';
  element.appendChild(rebuilt);

  return {
    targets,
    revert() {
      element.innerHTML = originalHTML;
      element.removeAttribute('aria-label');
    },
  };
}
