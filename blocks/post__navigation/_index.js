const initBlockTemplate_v2 = () => {
    let manualScroll = false;
    let manualScrollEndTimer;
    let manualScrollListener;

    function transliterate(text) {
        const map = {
            'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'zh',
            'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
            'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts',
            'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu',
            'я': 'ya'
        };

        return text
            .toLowerCase()
            .split('')
            .map(char => map[char] || char)
            .join('')
            .replace(/[^a-z0-9\s-]/g, '')
            .trim()
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    function scrollToSection(section) {
        manualScroll = true;

        if (manualScrollListener) {
            window.removeEventListener('scroll', manualScrollListener);
        }

        window.clearTimeout(manualScrollEndTimer);

        const finishManualScroll = () => {
            manualScroll = false;
            manualScrollListener = null;
        };

        const scheduleManualScrollEnd = () => {
            window.clearTimeout(manualScrollEndTimer);
            manualScrollEndTimer = window.setTimeout(() => {
                window.removeEventListener('scroll', manualScrollListener);
                finishManualScroll();
            }, 150);
        };

        manualScrollListener = scheduleManualScrollEnd;
        window.addEventListener('scroll', manualScrollListener, { passive: true });

        section.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });

        scheduleManualScrollEnd();
    }

    function centerActiveLink(navContainer, link) {
        if (!navContainer || !link) return;

        const li = link.closest('li');
        const target = li || link;
        const scrollAmount =
            target.offsetLeft - (navContainer.clientWidth / 2) + (target.offsetWidth / 2);

        navContainer.scrollTo({
            left: scrollAmount,
            behavior: 'smooth'
        });
    }

    function prepareCollapsedNavigation(navContainer) {
        const links = Array.from(navContainer.querySelectorAll('a:not(.post__navigation__fallback-bar)'));

        if (!links.length) return;

        let widestLabel = 0;

        links.forEach((link) => {
            const label = link.querySelector('.post__navigation__label');
            // scrollWidth preserves the label's natural width even while it is scaled.
            const labelWidth = label ? label.scrollWidth : link.offsetWidth;
            const itemHeight = link.offsetHeight;

            widestLabel = Math.max(widestLabel, labelWidth);
            link.closest('li')?.style.setProperty('--post-nav-item-height', `${itemHeight}px`);
            link.style.setProperty('--post-nav-bar-width', `${Math.max(1, (labelWidth / Math.max(widestLabel, labelWidth)) * 42)}px`);
        });

        // Recalculate bar lengths after the widest label is known.
        links.forEach((link) => {
            const label = link.querySelector('.post__navigation__label');
            const labelWidth = label ? label.scrollWidth : link.offsetWidth;
            link.style.setProperty('--post-nav-bar-width', `${Math.max(1, (labelWidth / widestLabel) * 42)}px`);
        });

        navContainer.style.setProperty('--post-nav-expanded-width', `${Math.max(widestLabel, 288)}px`);
    }

    function ensureMinimumMobileBars(navContainer) {
        const list = navContainer.querySelector('ul');
        if (!list) return;

        list.querySelectorAll('.post__navigation__fallback').forEach((item) => item.remove());

        const links = Array.from(list.querySelectorAll('a:not(.post__navigation__fallback-bar)'));
        navContainer.classList.toggle('post__navigation--empty', links.length === 0);
        navContainer.classList.toggle('post__navigation--single', links.length === 1);

        const fallbackWidths = [18, 30, 42];
        const missingBars = Math.max(0, 3 - links.length);

        for (let index = 0; index < missingBars; index += 1) {
            const item = document.createElement('li');
            const bar = document.createElement('a');
            const label = document.createElement('span');

            item.className = 'post__navigation__fallback';
            bar.className = 'post__navigation__fallback-bar';
            bar.setAttribute('aria-hidden', 'true');
            bar.tabIndex = -1;
            bar.style.setProperty('--post-nav-bar-width', `${fallbackWidths[links.length + index]}px`);
            label.className = 'post__navigation__label';
            label.textContent = '\u00a0';
            bar.appendChild(label);
            item.appendChild(bar);
            list.appendChild(item);
        }
    }

    function initMobilePostNavigation(navContainer) {
        const mobileViewport = window.matchMedia('(max-width: 767px)');
        const isWorkPage = document.body.matches('.single-pd-works, .post-type-pd-works')
            || Boolean(document.querySelector('.work-context-navigation'));
        const isJunkPage = document.body.matches('.single-junk, .post-type-junk');

        if (!isWorkPage && !isJunkPage) return;

        document.body.classList.add('has-mobile-context-navigation');

        const menu = document.createElement('aside');
        menu.className = 'mobile-work-menu';
        menu.setAttribute('aria-hidden', 'true');
        menu.innerHTML = '<div class="mobile-work-menu__content"></div>';
        document.body.appendChild(menu);

        const menuContent = menu.querySelector('.mobile-work-menu__content');
        const searchModal = document.querySelector('.search-modal');
        const searchTrigger = document.querySelector('.search-trigger-icon');
        let scrollPosition = 0;
        let allowChapterNavigation = false;
        let burgerCount = -1;
        const menuColors = ['_red', '_green', '_blue', '_yellow', '_purple', '_color_5'];

        const createGroup = (title, items, className = '') => {
            if (!items.length) return;

            const group = document.createElement('section');
            group.className = `mobile-work-menu__group ${className}`.trim();
            const heading = document.createElement('p');
            const list = document.createElement('div');

            heading.className = 'mobile-work-menu__group-title';
            heading.textContent = title;
            list.className = 'mobile-work-menu__group-links';
            items.forEach((item) => list.appendChild(item));
            group.append(heading, list);
            menuContent.appendChild(group);
        };

        const buildMenu = () => {
            menuContent.replaceChildren();

            document.querySelectorAll('.work-context-navigation__row').forEach((row) => {
                const title = row.querySelector('.work-context-navigation__group')?.textContent.trim();
                const items = Array.from(row.querySelectorAll('.work-context-navigation__items > *')).map((item) => {
                    const clone = item.cloneNode(true);
                    const currentItem = clone.matches('.work-context-navigation__current')
                        ? clone
                        : clone.querySelector('.work-context-navigation__current');

                    if (currentItem) {
                        const label = document.createElement('span');
                        label.className = 'mobile-work-menu__active-label';
                        label.textContent = currentItem.textContent;
                        currentItem.replaceChildren(label);
                    }

                    return clone;
                });
                if (title) createGroup(title, items, 'mobile-work-menu__context');
            });

            const chapterLinks = Array.from(navContainer.querySelectorAll('a:not(.post__navigation__fallback-bar)'));
            const chapters = chapterLinks.map((link, index) => {
                const item = link.cloneNode(true);
                if (item.classList.contains('active')) {
                    item.querySelector('.post__navigation__label')?.classList.add('mobile-work-menu__active-label');
                }
                item.addEventListener('click', (event) => {
                    event.preventDefault();
                    closeMenu();
                    allowChapterNavigation = true;
                    chapterLinks[index].click();
                    allowChapterNavigation = false;
                });
                return item;
            });
            createGroup(isJunkPage ? 'по свалке' : 'по работе', chapters, 'mobile-work-menu__chapters');
        };

        const setCrossState = (isOpen) => {
            const items = Array.from(navContainer.querySelectorAll('li'));
            items.forEach((item) => item.classList.remove('mobile-work-menu__cross-a', 'mobile-work-menu__cross-b'));

            if (!isOpen || items.length < 3) return;

            const targetY = navContainer.getBoundingClientRect().bottom - 22;
            const crossItems = [items.at(-3), items.at(-1)];

            crossItems.forEach((item, index) => {
                const rect = item.getBoundingClientRect();
                item.style.setProperty('--mobile-cross-shift', `${targetY - (rect.top + (rect.height / 2))}px`);
                item.classList.add(index === 0 ? 'mobile-work-menu__cross-a' : 'mobile-work-menu__cross-b');
            });
        };

        const lockPage = () => {
            scrollPosition = window.scrollY;
            document.body.style.position = 'fixed';
            document.body.style.top = `-${scrollPosition}px`;
            document.body.style.width = '100%';
            document.body.style.overflow = 'hidden';
        };

        const unlockPage = () => {
            const root = document.documentElement;
            const previousScrollBehavior = root.style.scrollBehavior;

            document.body.style.position = '';
            document.body.style.top = '';
            document.body.style.width = '';
            document.body.style.overflow = '';
            root.style.scrollBehavior = 'auto';

            window.requestAnimationFrame(() => {
                window.scrollTo(0, scrollPosition);
                window.requestAnimationFrame(() => {
                    root.style.scrollBehavior = previousScrollBehavior;
                });
            });
        };

        const closeSearch = () => {
            if (!searchModal?.classList.contains('_open')) return;

            // Reuse the header's existing state/label/focus handling.
            if (searchTrigger) {
                searchTrigger.click();
            } else {
                searchModal.classList.remove('_open');
                document.body.classList.remove('_open');
            }
        };

        const openMenu = () => {
            if (!mobileViewport.matches || menu.classList.contains('is-open')) return;

            closeSearch();
            buildMenu();
            lockPage();
            burgerCount = (burgerCount + 1) % menuColors.length;
            menu.classList.remove(...menuColors);
            menu.classList.add(menuColors[burgerCount]);
            document.body.classList.add('_open');
            document.querySelector('.footer')?.classList.add('_hide');
            navContainer.classList.add('is-mobile-menu-open');
            setCrossState(true);
            menu.classList.add('is-open');
            menu.setAttribute('aria-hidden', 'false');
        };

        const closeMenu = () => {
            if (!menu.classList.contains('is-open')) return;

            menu.classList.remove('is-open');
            menu.setAttribute('aria-hidden', 'true');
            navContainer.classList.remove('is-mobile-menu-open');
            setCrossState(false);
            document.body.classList.remove('_open');
            document.querySelector('.footer')?.classList.remove('_hide');
            unlockPage();
        };

        navContainer.setAttribute('role', 'button');
        navContainer.setAttribute(
            'aria-label',
            isJunkPage ? 'Открыть навигацию по свалке' : 'Открыть навигацию по работе'
        );
        navContainer.setAttribute('tabindex', '0');
        navContainer.addEventListener('click', (event) => {
            if (!mobileViewport.matches || allowChapterNavigation) return;
            event.preventDefault();
            event.stopPropagation();
            menu.classList.contains('is-open') ? closeMenu() : openMenu();
        }, true);
        navContainer.addEventListener('keydown', (event) => {
            if (!mobileViewport.matches || !['Enter', ' '].includes(event.key)) return;
            event.preventDefault();
            menu.classList.contains('is-open') ? closeMenu() : openMenu();
        });
        document.addEventListener('click', (event) => {
            if (!mobileViewport.matches || !menu.classList.contains('is-open')) return;
            if (event.target.closest('.search-trigger-icon')) closeMenu();
        }, true);
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') closeMenu();
        });
        mobileViewport.addEventListener('change', (event) => {
            if (!event.matches) closeMenu();
        });
    }

    function pageHeading() {
        const navContainer = document.querySelector('.post__navigation');
        const mainBlock = document.querySelector('.single__content');
        const pageBody = mainBlock || document.body;
        const pageHeadings = Array.from(pageBody.querySelectorAll('h2, h3, h4, h5, h6'));

        if (!navContainer || !pageHeadings.length) return;

        const usedIds = new Set();

        pageHeadings.forEach((el) => {
            let id = transliterate(el.textContent);

            if (usedIds.has(id)) {
                let counter = 1;
                while (usedIds.has(`${id}-${counter}`)) {
                    counter++;
                }
                id = `${id}-${counter}`;
            }

            usedIds.add(id);
            el.setAttribute('id', id);
            el.setAttribute('tag-name', el.tagName);

            const li = document.createElement('li');
            const a = document.createElement('a');
            const label = document.createElement('span');

            a.href = '#' + id;
            a.title = el.textContent;
            label.classList.add('post__navigation__label');
            label.textContent = el.textContent;
            a.classList.add(
                'dan__page-navigation__item__' + el.tagName.toLowerCase(),
                'dan__page-navigation__item__heading'
            );
            a.appendChild(label);

            li.appendChild(a);

            const ul = navContainer.querySelector('ul');
            if (ul) {
                ul.appendChild(li);
            }
        });
    }

    function highlightLink() {
        const mainBlock = document.querySelector('.single__content') || document.body;
        const sections = Array.from(mainBlock.querySelectorAll('h2, h3, h4, h5, h6'));
        const navContainer = document.querySelector('.post__navigation');
        const navLinks = navContainer ? Array.from(navContainer.querySelectorAll('a:not(.post__navigation__fallback-bar)')) : [];

        if (!navContainer || !sections.length || !navLinks.length) return;

        let lastActiveIndex = -1;

        function setActiveLink(activeIndex) {
            navLinks.forEach((link, index) => {
                if (index === activeIndex) {
                    link.classList.add('active');
                    centerActiveLink(navContainer, link);
                } else {
                    link.classList.remove('active');
                }
            });
        }

        function updateNavigation() {
            if (manualScroll) return;

            let activeIndex = -1;
            const isAtTop = window.scrollY <= 100;
            const isAtBottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 100;

            if (isAtTop) {
                activeIndex = 0;
            } else if (isAtBottom) {
                activeIndex = sections.length - 1;
            } else {
                sections.forEach((section, index) => {
                    const rect = section.getBoundingClientRect();

                    if (rect.top <= window.innerHeight * 0.2 && rect.bottom >= window.innerHeight * 0.1) {
                        activeIndex = index;
                    }
                });
            }

            if (activeIndex === -1 && lastActiveIndex !== -1) {
                activeIndex = lastActiveIndex;
            } else if (activeIndex !== -1) {
                lastActiveIndex = activeIndex;
            }

            if (activeIndex !== -1) {
                setActiveLink(activeIndex);
            }
        }

        navLinks.forEach((link, index) => {
            link.addEventListener('click', (e) => {
                e.preventDefault();

                const targetSection = sections[index];
                if (!targetSection) return;

                manualScroll = true;
                setActiveLink(index);

                const parentContentBlock = targetSection.closest('.more-content');

                if (parentContentBlock && !parentContentBlock.classList.contains('active')) {
                    const button = parentContentBlock.previousElementSibling;

                    parentContentBlock.style.height = parentContentBlock.scrollHeight + 'px';
                    parentContentBlock.classList.add('active');

                    if (button && button.classList.contains('more-button')) {
                        button.textContent = 'Свернуть ▲';
                    }

                    parentContentBlock.addEventListener('transitionend', function onTransitionEnd() {
                        parentContentBlock.removeEventListener('transitionend', onTransitionEnd);

                        setTimeout(() => {
                            scrollToSection(targetSection);
                        }, 100);
                    }, { once: true });
                } else {
                    setTimeout(() => {
                        scrollToSection(targetSection);
                    }, 50);
                }
            });
        });

        window.addEventListener('scroll', updateNavigation);
        updateNavigation();
    }

    document.addEventListener('DOMContentLoaded', () => {
        if (!document.querySelector('.post__navigation')) return;

        pageHeading();
        const navContainer = document.querySelector('.post__navigation');
        ensureMinimumMobileBars(navContainer);
        prepareCollapsedNavigation(navContainer);
        initMobilePostNavigation(navContainer);
        highlightLink();

        window.addEventListener('resize', () => prepareCollapsedNavigation(navContainer));
        document.fonts?.ready.then(() => prepareCollapsedNavigation(navContainer));
    });
};

initBlockTemplate_v2();
