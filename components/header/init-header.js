import { Header } from './Header';

let wwzrdsHeader;

document.addEventListener('DOMContentLoaded', () => {
  const headerDomElement = document.querySelector('.header');
  const revealCurrentWorkNavigationItem = () => {
    if (!window.matchMedia('(min-width: 768px)').matches) return;

    document.querySelectorAll('.work-context-navigation__items').forEach((items) => {
      const current = items.querySelector('.work-context-navigation__current');
      if (!current) return;

      const itemsRect = items.getBoundingClientRect();
      const currentRect = current.getBoundingClientRect();
      const visibleInset = 16;

      if (currentRect.left < itemsRect.left + visibleInset) {
        items.scrollLeft -= itemsRect.left + visibleInset - currentRect.left;
      } else if (currentRect.right > itemsRect.right - visibleInset) {
        items.scrollLeft += currentRect.right - (itemsRect.right - visibleInset);
      }
    });
  };

  window.requestAnimationFrame(revealCurrentWorkNavigationItem);

  // const headerWrapper = document.querySelector('.header__wrapper');

  // if (headerWrapper && headerWrapper.querySelector('.work-context-navigation')) {
  //   const updateHeaderHeight = () => {
  //     document.documentElement.style.setProperty('--work-header-height', `${headerWrapper.offsetHeight}px`);
  //   };

  //   updateHeaderHeight();
  //   new ResizeObserver(updateHeaderHeight).observe(headerWrapper);
  // }

  if (headerDomElement) {
    wwzrdsHeader = new Header(headerDomElement);
        wwzrdsHeader.search();
        // wwzrdsHeader.burger();
    // wwzrdsHeader.headerOut();
    // wwzrdsHeader.headerOut('.header__top__right .header__navigation._main');
    // wwzrdsHeader.headerOut('.header__navigation._contact');

    // headerOut({
    //   selector: '.header__navigation._main',
    //   outClass: 'out',
    //   startHideAfter: 100,
    //   hideDistance: 20,
    //   showDistance: 160,
    //   topVisibleOffset: 60
    // });

    // headerOut({
    //   selector: '.header__navigation._contact',
    //   outClass: 'out',
    //   startHideAfter: 100,
    //   hideDistance: 20,
    //   showDistance: 160,
    //   topVisibleOffset: 60
    // });

    wwzrdsHeader.headerOut({
      // selector: '.header__navigation._main, .header__navigation._contact',
      selector: '.header__wrapper',
      outClass: 'out',
      startHideAfter: 100,
      hideDistance: 20,
      showDistance: 160,
      topVisibleOffset: 60
    });
    // wwzrdsHeader.headerOut('.header__top__logo');
    // wwzrdsHeader.pageNavLinks();
    // wwzrdsHeader.highlightLink();

    // wwzrdsHeader.pageHeading();
  }
});

export { wwzrdsHeader };
