// ========================================
// 1. FUNCIÓN DE FILTRADO
// ========================================
function matchesPokemon(pokemon, searchTerm, typeFilter, generationFilter) {
  const term = searchTerm.toLowerCase().trim();
  const matchesName = pokemon.name.toLowerCase().includes(term);
  const matchesNumber = pokemon.number.includes(term);
  const matchesSearch = term === '' || matchesName || matchesNumber;

  const matchesType = typeFilter
    ? pokemon.types.some((t) => t.toLowerCase() === typeFilter.toLowerCase())
    : true;

  const matchesGeneration = generationFilter
    ? pokemon.generation === generationFilter
    : true;

  return matchesSearch && matchesType && matchesGeneration;
}

// ========================================
// 2. ACTUALIZAR VISUAL DE TAGS
// ========================================
function updateFilterTags(typeFilter, generationFilter) {
  const generationTag = document.getElementById('generationTag');
  const typeTag = document.getElementById('typeTag');
  const clearFilters = document.getElementById('clearFilters');

  if (generationTag) {
    if (generationFilter) {
      generationTag.classList.remove('hidden');
      generationTag.textContent = `Generación: ${generationFilter}`;
    } else {
      generationTag.classList.add('hidden');
    }
  }

  if (typeTag) {
    if (typeFilter) {
      typeTag.classList.remove('hidden');
      typeTag.textContent = `Tipo: ${typeFilter}`;
    } else {
      typeTag.classList.add('hidden');
    }
  }

  if (clearFilters) {
    clearFilters.classList.toggle('hidden', !(typeFilter || generationFilter));
  }
}

// ========================================
// 3. INICIALIZACIÓN
// ========================================
function initSearchFilter() {
  const form = document.getElementById('searchFilterForm');
  const searchInput = document.getElementById('searchInput');
  const typeSelect = document.getElementById('typeSelect');
  const generationSelect = document.getElementById('generationSelect');
  const pokemonList = document.getElementById('pokemon-grid');
  const countElement = document.getElementById('pokemon-count');
  const clearFilters = document.getElementById('clearFilters');

  if (!searchInput || !pokemonList || form?.dataset.initialized === 'true') {
    return;
  }

  if (form) {
    form.dataset.initialized = 'true';
    form.addEventListener('submit', (e) => e.preventDefault());
  }

  const cards = Array.from(pokemonList.querySelectorAll('li[data-name]'));
  const cardIndex = cards.map((card) => ({
    el: card,
    name: card.dataset.name || '',
    number: card.dataset.number || '',
    types: (card.dataset.types || '').split(',').filter(Boolean),
    generation: card.dataset.generation || '',
  }));

  function filterAndRender() {
    const searchTerm = searchInput.value;
    const typeFilter = typeSelect ? typeSelect.value : '';
    const generationFilter = generationSelect ? generationSelect.value : '';
    const hasActiveFilter = searchTerm.trim() !== '' || typeFilter !== '' || generationFilter !== '';

    updateFilterTags(typeFilter, generationFilter);

    const paginationComponent = document.querySelector('.pagination-component');

    if (!hasActiveFilter) {
      if (countElement) {
        countElement.innerHTML = `${cardIndex.length} Pókemon <span class="text-white">encontrados</span>`;
      }
      if (window.__pokePagination?.refresh) {
        window.__pokePagination.refresh();
      } else {
        cardIndex.forEach(({ el }) => {
          el.style.display = 'block';
        });
      }
      return;
    }

    if (paginationComponent) {
      paginationComponent.style.display = 'none';
    }

    let matchCount = 0;
    cardIndex.forEach((pokemon) => {
      const matched = matchesPokemon(pokemon, searchTerm, typeFilter, generationFilter);
      pokemon.el.style.display = matched ? 'block' : 'none';
      if (matched) matchCount++;
    });

    if (countElement) {
      countElement.innerHTML = `${matchCount} Pókemon <span class="text-white">encontrados</span>`;
    }
  }

  searchInput.addEventListener('input', filterAndRender);
  typeSelect?.addEventListener('change', filterAndRender);
  generationSelect?.addEventListener('change', filterAndRender);

  clearFilters?.addEventListener('click', (e) => {
    e.preventDefault();
    searchInput.value = '';
    if (typeSelect) typeSelect.value = '';
    if (generationSelect) generationSelect.value = '';
    filterAndRender();
  });
}

if (typeof window !== 'undefined') {
  document.addEventListener('astro:page-load', initSearchFilter);
}

export default { matchesPokemon };
