import Swiper from 'swiper';
import { Autoplay, EffectFade, Navigation, Pagination } from "swiper/modules";

export function initSwiper() {
  const swipers = document.querySelectorAll('.swiper');

  swipers.forEach((swiperEl) => {
    if (swiperEl.getAttribute('data-initialized') === 'true') {
      return;
    }

    swiperEl.setAttribute('data-initialized', 'true');
    const optionsJson = swiperEl.getAttribute('data-options') || '{}';
    let customOptions = {};

    try {
      customOptions = JSON.parse(optionsJson);
    } catch (e) {
      console.warn('Invalid JSON in data-options:', e);
    }

    const nextEl = swiperEl.querySelector('.swiper-button-next');
    const prevEl = swiperEl.querySelector('.swiper-button-prev');
    const paginationEl = swiperEl.querySelector('.swiper-pagination');

    new Swiper(swiperEl, {
      ...customOptions,
      ...(nextEl && prevEl ? { navigation: { nextEl, prevEl } } : {}),
      ...(paginationEl ? { pagination: { el: paginationEl, clickable: true } } : {}),
      modules: [Navigation, Pagination, Autoplay, EffectFade],
    });
  });
}

if (typeof window !== 'undefined') {
  document.addEventListener('astro:page-load', () => {
    document.querySelectorAll('.swiper').forEach((swiperEl) => {
      swiperEl.removeAttribute('data-initialized');
    });
    initSwiper();
  });
}
