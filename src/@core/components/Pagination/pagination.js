const getVisiblePages = (currentPage, totalPages) => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) {
    pages.push('...');
  }

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (end < totalPages - 1) {
    pages.push('...');
  }

  pages.push(totalPages);
  return pages;
};

function initPagination() {
  const pagination = document.querySelector('.pagination-component');
  const containerCards = document.getElementById('pokemon-grid') || pagination?.previousElementSibling;

  if (!pagination || !containerCards) {
    return;
  }

  const groupPerPage = parseInt(pagination.dataset.group || '12', 10) || 12;
  const cards = Array.from(containerCards.querySelectorAll('li'));
  const containerPagination = pagination.querySelector('.container-pagination');
  const buttonNavigationPrev = pagination.querySelector('.button-navigation-prev');
  const buttonNavigationNext = pagination.querySelector('.button-navigation-next');

  const totalPages = Math.max(1, Math.ceil(cards.length / groupPerPage));
  let numberPage = Math.min(
    Math.max(1, parseInt(sessionStorage.getItem('currentPage') || '1', 10) || 1),
    totalPages
  );

  if (totalPages <= 1) {
    pagination.style.display = 'none';
  } else {
    pagination.style.display = 'flex';
  }

  const renderPaginationButtons = (currentPage) => {
    if (!containerPagination) return;
    containerPagination.innerHTML = '';

    const visiblePages = getVisiblePages(currentPage, totalPages);

    visiblePages.forEach((page) => {
      if (page === '...') {
        const ellipsis = document.createElement('span');
        ellipsis.classList.add('font-pokemon-600', 'tracking-widest');
        ellipsis.setAttribute('aria-hidden', 'true');
        ellipsis.textContent = '...';
        containerPagination.appendChild(ellipsis);
      } else {
        const button = document.createElement('button');
        button.type = 'button';
        button.classList.add('button-pagination', `button-pagination-${page}`);
        button.textContent = String(page);
        button.setAttribute('aria-label', `Ir a la página ${page}`);

        if (page === currentPage) {
          button.classList.add('active');
          button.setAttribute('aria-current', 'page');
        }

        button.addEventListener('click', () => {
          numberPage = page;
          showHideCards(numberPage);
          sessionStorage.setItem('currentPage', String(numberPage));
        });

        containerPagination.appendChild(button);
      }
    });
  };

  const showHideCards = (page) => {
    const startIndex = (page - 1) * groupPerPage;
    const endIndex = startIndex + groupPerPage;

    cards.forEach((card, index) => {
      card.style.display = index >= startIndex && index < endIndex ? 'block' : 'none';
    });

    renderPaginationButtons(page);

    if (buttonNavigationPrev) {
      const isFirst = page === 1;
      buttonNavigationPrev.classList.toggle('desactive-nav', isFirst);
      buttonNavigationPrev.disabled = isFirst;
      if (isFirst) {
        sessionStorage.removeItem('currentPage');
      }
    }

    if (buttonNavigationNext) {
      const isLast = page === totalPages;
      buttonNavigationNext.classList.toggle('desactive-nav', isLast);
      buttonNavigationNext.disabled = isLast;
    }
  };

  if (pagination.dataset.initialized !== 'true') {
    pagination.dataset.initialized = 'true';

    buttonNavigationPrev?.addEventListener('click', () => {
      if (numberPage > 1) {
        numberPage--;
        sessionStorage.setItem('currentPage', String(numberPage));
        showHideCards(numberPage);
      }
    });

    buttonNavigationNext?.addEventListener('click', () => {
      if (numberPage < totalPages) {
        numberPage++;
        sessionStorage.setItem('currentPage', String(numberPage));
        showHideCards(numberPage);
      }
    });

    cards.forEach((card, index) => {
      const link = card.querySelector('a');
      link?.addEventListener('click', () => {
        sessionStorage.setItem('selectedCardIdx', String(index));
      });
    });
  }

  window.__pokePagination = {
    refresh: () => {
      pagination.style.display = totalPages <= 1 ? 'none' : 'flex';
      showHideCards(numberPage);
    },
  };

  showHideCards(numberPage);

  const savedCardIdx = parseInt(sessionStorage.getItem('selectedCardIdx') || '-1', 10);
  if (savedCardIdx >= 0 && cards[savedCardIdx] && cards[savedCardIdx].style.display !== 'none') {
    cards[savedCardIdx].scrollIntoView({ behavior: 'smooth', block: 'center' });
    sessionStorage.removeItem('selectedCardIdx');
  }
}

if (typeof window !== 'undefined') {
  document.addEventListener('astro:page-load', initPagination);
}
