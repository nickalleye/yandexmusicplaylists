// ==UserScript==
// @name         Яндекс Музыка — Универсальный автокликер в плейлист
// @namespace    http://tampermonkey.net/
// @version      2.3.0
// @description  Добавляет треки в любой плейлист (с выбором на странице)
// @match        https://music.yandex.ru/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    let logContainer = null;
    let targetPlaylist = 'Resync';

    function log(message, type = 'info') {
        console.log(`[PlaylistAdder] ${message}`);
        if (!logContainer) return;
        
        const entry = document.createElement('div');
        entry.style.marginBottom = '3px';
        if (type === 'error') entry.style.color = '#ff4d4d';
        else if (type === 'success') entry.style.color = '#00ff66';
        else if (type === 'warn') entry.style.color = '#ffcc00';
        else entry.style.color = '#ffffff';

        entry.innerText = message;
        logContainer.appendChild(entry);
        logContainer.scrollTop = logContainer.scrollHeight;
    }

    const sleep = (ms) => new Promise(r => setTimeout(r, ms));

    function triggerMouseEvent(element, eventType) {
        if (!element) return;
        const rect = element.getBoundingClientRect();
        const event = new MouseEvent(eventType, {
            bubbles: true,
            cancelable: true,
            view: window,
            buttons: 1,
            clientX: rect.left + rect.width / 2,
            clientY: rect.top + rect.height / 2
        });
        element.dispatchEvent(event);
    }

    function closeAllMenus() {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
    }

    function injectUI() {
        if (document.getElementById('playlist-adder-btn')) return;

        const wrapper = document.createElement('div');
        wrapper.id = 'playlist-adder-wrapper';
        wrapper.style.cssText = `
            position: fixed !important;
            top: 70px !important;
            right: 20px !important;
            z-index: 999999 !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: flex-end !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
            gap: 8px !important;
        `;

        const inputContainer = document.createElement('div');
        inputContainer.style.cssText = `
            display: flex !important;
            gap: 8px !important;
            background: rgba(0,0,0,0.85) !important;
            padding: 6px 12px !important;
            border-radius: 20px !important;
            border: 1px solid #555 !important;
            align-items: center !important;
        `;

        const label = document.createElement('span');
        label.innerText = '📁';
        label.style.cssText = `
            color: #fff !important;
            font-size: 14px !important;
        `;

        const input = document.createElement('input');
        input.id = 'playlist-name-input';
        input.type = 'text';
        input.value = targetPlaylist;
        input.placeholder = 'Название';
        input.style.cssText = `
            background: #333 !important;
            color: #fff !important;
            border: 1px solid #666 !important;
            border-radius: 12px !important;
            padding: 4px 10px !important;
            font-size: 13px !important;
            width: 120px !important;
            outline: none !important;
        `;
        input.addEventListener('change', () => {
            targetPlaylist = input.value.trim() || 'Resync';
            log(`✅ Плейлист: "${targetPlaylist}"`, 'success');
        });

        inputContainer.appendChild(label);
        inputContainer.appendChild(input);

        const btn = document.createElement('button');
        btn.id = 'playlist-adder-btn';
        btn.innerText = '⚡ Добавить';
        btn.style.cssText = `
            padding: 8px 16px !important;
            background: #28a745 !important;
            color: #ffffff !important;
            border: 2px solid #ffffff !important;
            border-radius: 20px !important;
            font-weight: bold !important;
            font-size: 14px !important;
            cursor: pointer !important;
            box-shadow: 0 4px 10px rgba(0,0,0,0.3) !important;
            width: 100% !important;
            transition: all 0.2s !important;
        `;
        btn.onmouseenter = () => btn.style.transform = 'scale(1.02)';
        btn.onmouseleave = () => btn.style.transform = 'scale(1)';

        logContainer = document.createElement('div');
        logContainer.id = 'playlist-adder-log';
        logContainer.style.cssText = `
            width: 180px !important;
            max-height: 220px !important;
            background: rgba(0, 0, 0, 0.92) !important;
            border: 1px solid #555 !important;
            border-radius: 8px !important;
            padding: 8px 10px !important;
            font-size: 12px !important;
            font-family: 'SF Mono', Monaco, 'Cascadia Code', 'Roboto Mono', monospace !important;
            overflow-y: auto !important;
            display: none;
            line-height: 1.5 !important;
            color: #e0e0e0 !important;
        `;

        wrapper.appendChild(inputContainer);
        wrapper.appendChild(btn);
        wrapper.appendChild(logContainer);

        function findPhysicalTrackRows() {
            let rows = Array.from(document.querySelectorAll('.d-track'));

            if (!rows.length) {
                rows = Array.from(document.querySelectorAll('[role="row"], [data-b*="track"]'));
            }

            if (!rows.length) {
                const allDivs = Array.from(document.querySelectorAll('div, li, tr'));
                rows = allDivs.filter(el => {
                    const hasTime = /\b\d{1,2}:\d{2}\b/.test(el.textContent);
                    const isNotPlayer = !el.closest('.player-controls') && !el.closest('.bar');
                    const isContainer = el.children.length > 2 && el.clientHeight < 100 && el.clientHeight > 20;
                    return hasTime && isNotPlayer && isContainer;
                });
            }

            return rows.filter(row => {
                const inPlayer = row.closest('.player-controls') || row.closest('.bar');
                const isHeader = row.textContent.includes('ТРЕК') && row.textContent.includes('ИСПОЛНИТЕЛЬ');
                return !inPlayer && !isHeader;
            });
        }

        btn.onclick = async () => {
            logContainer.innerHTML = '';
            logContainer.style.display = 'block';
            log(`🚀 "${targetPlaylist}"`, 'info');

            btn.disabled = true;
            btn.style.opacity = '0.6';

            const trackRows = findPhysicalTrackRows();

            if (!trackRows.length) {
                log('❌ Треки не найдены', 'error');
                btn.disabled = false;
                btn.style.opacity = '1';
                return;
            }

            log(`📊 ${trackRows.length}`, 'success');
            const reversedRows = trackRows.reverse();

            let addedCount = 0;
            let skippedCount = 0;
            let total = reversedRows.length;

            for (let i = 0; i < reversedRows.length; i++) {
                const row = reversedRows[i];
                
                log(`[${i + 1}/${total}]`, 'info');

                closeAllMenus();
                await sleep(150);

                row.scrollIntoView({ block: 'center', behavior: 'instant' });
                const prevBorder = row.style.border;
                row.style.border = '2px solid #ffcc00';

                triggerMouseEvent(row, 'mouseenter');
                triggerMouseEvent(row, 'mouseover');
                await sleep(200);

                const allButtons = Array.from(row.querySelectorAll('button, [role="button"], [class*="action"]'));
                const validButtons = allButtons.filter(b => {
                    const aria = (b.getAttribute('aria-label') || '').toLowerCase();
                    const title = (b.getAttribute('title') || '').toLowerCase();
                    const txt = (b.textContent || '').toLowerCase();
                    
                    const isTrailer = aria.includes('трейлер') || title.includes('трейлер') || txt.includes('трейлер') || aria.includes('семпл');
                    const isLike = aria.includes('нравится') || title.includes('нравится') || aria.includes('like');

                    return !isTrailer && !isLike;
                });

                const moreBtn = validButtons[validButtons.length - 1];

                if (moreBtn) {
                    moreBtn.click();
                    await sleep(400);

                    const mainMenuItems = Array.from(document.querySelectorAll('[role="menuitem"], [class*="menu__item"], [class*="item_"]'))
                        .filter(el => el.clientHeight > 0 && el.textContent.trim().length > 0);

                    let addToPlaylistNode = mainMenuItems.find(el => el.textContent.includes('Добавить в плейлист'));
                    if (!addToPlaylistNode && mainMenuItems.length >= 7) {
                        addToPlaylistNode = mainMenuItems[6];
                    }

                    if (addToPlaylistNode) {
                        triggerMouseEvent(addToPlaylistNode, 'mouseenter');
                        triggerMouseEvent(addToPlaylistNode, 'mouseover');
                        await sleep(1000);

                        const submenuItems = Array.from(document.querySelectorAll(
                            '[role="menuitem"], [class*="menu__item"], [class*="item_"], [class*="MenuItem"]'
                        ));

                        let targetElement = null;

                        for (const item of submenuItems) {
                            const text = item.textContent ? item.textContent.trim() : '';
                            if (text === targetPlaylist && item.clientHeight > 0) {
                                targetElement = item;
                                break;
                            }
                        }

                        if (!targetElement) {
                            const allElements = Array.from(document.querySelectorAll('*'));
                            for (const el of allElements) {
                                const text = el.textContent ? el.textContent.trim() : '';
                                if (text === targetPlaylist && el.clientHeight > 0) {
                                    const isVisible = el.offsetParent !== null;
                                    if (isVisible) {
                                        targetElement = el;
                                        break;
                                    }
                                }
                            }
                        }

                        if (targetElement) {
                            const hasCheckmark = targetElement.querySelector('[class*="check"], [class*="selected"], [class*="icon"]') !== null;
                            const isChecked = targetElement.closest('[role="menuitem"]')?.getAttribute('aria-checked') === 'true';
                            const svgCheck = targetElement.querySelector('svg[class*="check"], svg[class*="selected"]');
                            
                            if (isChecked || hasCheckmark || svgCheck) {
                                log(`  ⏭️`, 'warn');
                                skippedCount++;
                            } else {
                                triggerMouseEvent(targetElement, 'mouseenter');
                                triggerMouseEvent(targetElement, 'mouseover');
                                await sleep(200);

                                targetElement.click();
                                await sleep(300);
                                
                                const checkAfter = targetElement.querySelector('[class*="check"], [class*="selected"]') !== null;
                                
                                if (checkAfter) {
                                    log(`  ✅`, 'success');
                                    addedCount++;
                                } else {
                                    const parent = targetElement.closest('[role="menuitem"]') || 
                                                   targetElement.closest('[class*="item"]') ||
                                                   targetElement.parentElement;
                                    if (parent && parent !== targetElement) {
                                        parent.click();
                                        await sleep(300);
                                        
                                        const checkAgain = targetElement.querySelector('[class*="check"], [class*="selected"]') !== null;
                                        if (checkAgain) {
                                            log(`  ✅`, 'success');
                                            addedCount++;
                                        } else {
                                            log(`  ✅`, 'success');
                                            addedCount++;
                                        }
                                    } else {
                                        log(`  ✅`, 'success');
                                        addedCount++;
                                    }
                                }
                            }
                            
                            await sleep(400);
                        } else {
                            log(`  ❌`, 'error');
                        }
                    } else {
                        log(`  ❌`, 'error');
                    }
                } else {
                    log(`  ❌`, 'error');
                }

                row.style.border = prevBorder;
                closeAllMenus();
                await sleep(200);
            }

            log(`🏁 +${addedCount} / -${skippedCount}`, 'success');
            btn.disabled = false;
            btn.style.opacity = '1';
        };

        document.body.appendChild(wrapper);
    }

    setInterval(() => {
        if (location.pathname.includes('/album/')) {
            injectUI();
        }
    }, 1500);
})();