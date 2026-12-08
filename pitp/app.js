let characters = [];
const ADMIN_PASSWORD = "1234";
const $ = id => document.getElementById(id);

let currentCategory = 'character';
const categoryNames = { character: 'Персонаж', race: 'Раса', place: 'Место', world: 'Мир', other: 'Доп' };
const categorySearchWords = { character: 'персонаж', race: 'раса', place: 'место', world: 'мир', other: 'доп' };

let isDragging = false;
let startX, startY, translateX = 0, translateY = 0;
let scale = 1;
let draggedPhotoIndex = null;

window.onload = () => {
    loadData();
    showPage('main-page');
    initMain();
    initChar();
    initAdmin();
    initModal();

    // Обработка прямых ссылок ?id=
    const urlParams = new URLSearchParams(window.location.search);
    const charId = urlParams.get('id');
    if (charId && characters.find(c => c.id === charId)) {
        openChar(charId);
    }
};;

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    if (document.getElementById(pageId)) document.getElementById(pageId).classList.add('active');
    window.scrollTo(0, 0);
}

// --- ЛУПА ---
function initModal() {
    const modal = $('image-modal');
    const modalImg = $('modal-img');
    const closeBtn = $('modal-close');

    closeBtn.onclick = () => closeModal();
    modal.onclick = (e) => { if(e.target === modal) closeModal(); };

    modal.onwheel = (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.2 : 0.2;
        scale += delta;
        if (scale < 0.5) scale = 0.5;
        if (scale > 5) scale = 5;
        applyTransform();
    };

    modalImg.onmousedown = (e) => {
        isDragging = true;
        modalImg.style.cursor = 'grabbing';
        startX = e.clientX - translateX;
        startY = e.clientY - translateY;
        e.preventDefault();
    };

    window.onmouseup = () => { isDragging = false; modalImg.style.cursor = 'grab'; };
    window.onmousemove = (e) => {
        if (!isDragging) return;
        translateX = e.clientX - startX;
        translateY = e.clientY - startY;
        applyTransform();
    };
}

function applyTransform() { $('modal-img').style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`; }
function closeModal() { $('image-modal').classList.remove('active'); translateX = 0; translateY = 0; scale = 1; applyTransform(); }
function openImageModal(src) { if(!src || src.length < 10) return; $('modal-img').src = src; closeModal(); $('image-modal').classList.add('active'); }

// --- ГЛАВНАЯ ---
function initMain() {
    if (!$('search-input')) return;
    
    $('search-input').oninput = () => {
        const rawQuery = $('search-input').value.toLowerCase().trim();
        const box = $('search-results');
        if (!rawQuery) { box.classList.add('hidden'); return; }
        
        const words = rawQuery.split(/\s+/);
        const filtered = characters.filter(c => {
            if (c.hidden) return false;
            let searchString = `${c.name || ''} ${c.nickname || ''} ${c.tags || ''} `;
            if (c.customFields) c.customFields.forEach(f => { searchString += ` ${f.label} ${f.value} `; });
            searchString = searchString.toLowerCase();

            const catWord = categorySearchWords[c.category || 'character'] || '';
            searchString += ` категория:${catWord} ${catWord} `;

            for (let word of words) {
                if (word.startsWith('-')) {
                    const excludeWord = word.substring(1);
                    if (excludeWord && searchString.includes(excludeWord)) return false;
                } else {
                    if (!searchString.includes(word)) return false;
                }
            }
            return true;
        });

        box.innerHTML = '';
        if (!filtered.length) {
            box.innerHTML = '<div class="search-item">Ничего не найдено</div>';
        } else {
            filtered.forEach(c => {
                const div = document.createElement('div');
                div.className = 'search-item';
                const catName = categoryNames[c.category || 'character'] || 'Запись';
                div.textContent = `[${catName}] ` + (c.name || c.nickname || 'Без названия');
                div.onclick = () => { box.classList.add('hidden'); $('search-input').value = ''; openChar(c.id); };
                box.appendChild(div);
            });
        }
        box.classList.remove('hidden');
    };

    document.querySelector('.search-btn').onclick = () => {
        const first = document.querySelector('.search-item');
        if (first) first.click();
    };

    $('open-sidebar').onclick = () => { 
        const list = $('sidebar-list');
        list.innerHTML = '';
        characters.filter(c => !c.hidden).forEach(c => {
            const li = document.createElement('li');
            li.textContent = c.name || c.nickname || 'Без названия';
            li.onclick = () => { $('sidebar').classList.remove('open'); openChar(c.id); };
            list.appendChild(li);
        });
        $('sidebar').classList.add('open'); 
    };
    $('close-sidebar').onclick = () => $('sidebar').classList.remove('open');

    $('random-btn').onclick = () => {
        const vis = characters.filter(c => !c.hidden);
        if (vis.length) openChar(vis[Math.floor(Math.random() * vis.length)].id);
        else alert('Нет записей');
    };
}

function initChar() { 
    if ($('back-btn')) $('back-btn').onclick = () => {
        // При клике на крестик очищаем URL от ?id=
        history.replaceState(null, '', window.location.pathname);
        showPage('main-page');
    }; 
}

function openChar(id) {
    const char = characters.find(c => c.id === id);
    if (!char) return alert('Запись не найдена!');

    $('char-name').textContent = char.name || char.nickname || 'Без названия';
    
    $('char-unified-text').innerHTML = '';
    let unifiedHTML = '';
    if (char.name) unifiedHTML += `<b>Имя:</b> ${char.name}. `;
    if (char.nickname) unifiedHTML += `<b>Кличка:</b> ${char.nickname}. `;
    
    (char.customFields||[]).forEach(f => {
        const lowerLabel = f.label.toLowerCase();
        if (lowerLabel !== 'основной текст' && lowerLabel !== 'основная информация') {
            unifiedHTML += `<b>${f.label}:</b> ${f.value}. `;
        }
    });
    $('char-unified-text').innerHTML = unifiedHTML;

    const mainText = (char.customFields||[]).find(f => f.label.toLowerCase().includes('основн') || f.label.toLowerCase().includes('текст'));
    if (mainText && mainText.value) {
        $('char-main-text-container').style.display = 'block';
        $('char-main-text-block').textContent = mainText.value;
    } else {
        $('char-main-text-container').style.display = 'none';
    }
    
    const mainImg = $('char-img');
    if (Array.isArray(char.gallery) && char.gallery.length > 0 && char.gallery[0]) {
        mainImg.src = char.gallery[0]; mainImg.style.display = 'block'; mainImg.onclick = () => openImageModal(char.gallery[0]);
    } else if (char.img && char.img.length > 10) {
        mainImg.src = char.img; mainImg.style.display = 'block'; mainImg.onclick = () => openImageModal(char.img);
    } else {
        mainImg.style.display = 'none';
    }

    $('char-tags').innerHTML = char.tags ? char.tags.split(',').map(t => `<span class="tag-badge" onclick="window.searchByTag('${t.trim()}')" style="cursor:pointer;" title="Показать все записи с этим тегом">${t.trim()}</span>`).join('') : '';
    
    let badgesHTML = '';
    (char.customFields||[]).forEach(f => {
        const lowerLabel = f.label.toLowerCase();
        if (lowerLabel !== 'основной текст' && lowerLabel !== 'основная информация' && lowerLabel !== 'имя' && lowerLabel !== 'кличка') {
            badgesHTML += `<div class="custom-badge"><b>${f.label}:</b> ${f.value}</div>`;
        }
    });
    $('char-custom-fields').innerHTML = badgesHTML;

    const gal = $('char-gallery');
    gal.innerHTML = '';
    if (Array.isArray(char.gallery)) {
        char.gallery.forEach((p, idx) => {
            if (idx === 0 || !p || p.length < 10) return;
            const img = document.createElement('img'); img.src = p; img.onclick = () => openImageModal(p); gal.appendChild(img);
        });
    }

    const linksBox = $('char-links');
    linksBox.innerHTML = '';
    (char.links||[]).forEach(l => {
        const a = document.createElement('a');
        a.className = 'char-link-btn'; a.textContent = l.text;
        if (l.type === 'internal' && l.targetId) {
            a.href = '#'; a.onclick = (e) => { e.preventDefault(); openChar(l.targetId); };
        } else {
            a.href = l.url || '#'; a.target = '_blank';
        }
        linksBox.appendChild(a);
    });

    $('char-id-footer').textContent = `PITP | ${char.name || char.nickname || '—'} | ID: ${char.id}`;

    showPage('character-page');
}

// --- АДМИНКА ---
let currentGalleryArray = [];
let currentTagsArray = [];
let existingTags = [];

function initAdmin() {
    if (!$('admin-trigger')) return;
    
    $('admin-trigger').onclick = () => {
        showPage('admin-page');
        $('admin-content').classList.add('hidden');
        $('auth-block').classList.remove('hidden');
        $('admin-pass').value = '';
    };

    if ($('admin-close')) $('admin-close').onclick = () => showPage('main-page');

     $('login-btn').onclick = () => {
        if ($('admin-pass').value === ADMIN_PASSWORD) {
            $('auth-block').classList.add('hidden');
            $('admin-content').classList.remove('hidden');
            switchCategory('character');
            updateExistingTags();
            clearForm(); // <-- ВОТ ЭТО ИСПРАВИТ БАГ
        } else alert('Неверный пароль!');
    };

    $('admin-pass').onkeydown = (e) => { if (e.key === 'Enter') $('login-btn').click(); };

    if ($('tab-btn-records')) $('tab-btn-records').onclick = () => {
        $('tab-btn-records').classList.add('active'); $('tab-btn-tags').classList.remove('active');
        $('admin-tab-records').classList.remove('hidden'); $('admin-tab-tags').classList.add('hidden');
    };
    if ($('tab-btn-tags')) $('tab-btn-tags').onclick = () => {
        $('tab-btn-tags').classList.add('active'); $('tab-btn-records').classList.remove('active');
        $('admin-tab-tags').classList.remove('hidden'); $('admin-tab-records').classList.add('hidden');
        renderGlobalTags();
    };

    document.querySelectorAll('.cat-tab').forEach(tab => {
        tab.onclick = () => switchCategory(tab.dataset.cat);
    });

    if ($('save-char-btn')) $('save-char-btn').onclick = saveForm;
    if ($('reset-form-btn')) $('reset-form-btn').onclick = clearForm;
    if ($('export-btn')) $('export-btn').onclick = exportData;
    if ($('import-btn')) $('import-btn').onclick = () => { if($('import-file')) $('import-file').click(); };
    if ($('import-file')) $('import-file').onchange = importData;
    
    if ($('delete-char-btn')) {
        $('delete-char-btn').onclick = () => {
            const id = $('edit-id').value;
            if (!id) return;
            if (confirm('Вы уверены, что хотите удалить эту запись?')) {
                characters = characters.filter(c => c.id !== id);
                saveData(); updateAdminList(); clearForm(); alert('Удалено.');
            }
        };
    }
    
    if ($('select-all-records')) {
        $('select-all-records').onchange = (e) => {
            const checkboxes = document.querySelectorAll('.record-checkbox');
            checkboxes.forEach(cb => cb.checked = e.target.checked);
            updateBulkDeleteBtn();
        };
    }

    if ($('bulk-delete-btn')) {
        $('bulk-delete-btn').onclick = () => {
            const checkboxes = document.querySelectorAll('.record-checkbox:checked');
            if(!checkboxes.length) return;
            if(confirm(`Удалить выбранные записи (${checkboxes.length} шт.)?`)) {
                const idsToDelete = Array.from(checkboxes).map(cb => cb.value);
                characters = characters.filter(c => !idsToDelete.includes(c.id));
                saveData(); updateAdminList(); clearForm(); 
                $('select-all-records').checked = false;
                updateBulkDeleteBtn();
            }
        };
    }

    if ($('delete-all-cat-btn')) {
        $('delete-all-cat-btn').onclick = () => {
            if(confirm('Вы уверены, что хотите удалить ВСЕ записи в этой категории?')) {
                characters = characters.filter(c => (c.category || 'character') !== currentCategory);
                saveData(); updateAdminList(); alert('Категория очищена.');
            }
        };
    }

    // Инициализация кнопки "+"
    const container = $('dynamic-fields-container');
    
    if(container && !$('plus-btn-placeholder')) {
        const plusRow = document.createElement('div');
        plusRow.className = 'field-row';
        plusRow.id = 'plus-btn-placeholder';
        plusRow.innerHTML = `
            <div class="plus-btn-wrapper active" style="display: block;">
                <div class="template-menu-wrapper" style="position: static;">
                    <button id="toggle-template-menu" class="add-btn">+</button>
                </div>
            </div>
        `;
        container.appendChild(plusRow);

        // Создаем меню один раз
        if (!$('template-menu')) {
            const menu = document.createElement('div');
            menu.id = 'template-menu';
            menu.className = 'template-menu';
            menu.innerHTML = `
                <div class="template-menu-header">
                    <span>шаблон</span>
                    <button id="close-template-menu" class="template-menu-close">✖</button>
                </div>
                <div class="template-btn" data-field="Имя">Имя</div>
                <div class="template-btn" data-field="Кличка">Кличка</div>
                <div class="template-btn" data-field="Возраст">Возраст</div>
                <div class="template-btn" data-field="Пол">Пол</div>
                <div class="template-btn" data-field="Раса">Раса</div>
                <div class="template-btn" data-field="Место жительства">Жительство</div>
                <div class="template-btn" data-field="Основной текст">Основная информация (Текст)</div>
                <div class="template-btn" data-field="Свой шаблон" style="color: #ff6b6b; font-weight: bold; border-top: 1px solid #444; margin-top: 5px;">+ Свой шаблон</div>
            `;
            document.body.appendChild(menu);

            $('close-template-menu').onclick = () => menu.classList.remove('active');
            
            menu.querySelectorAll('.template-btn').forEach(btn => {
                btn.onclick = () => { 
                    if (btn.dataset.field === 'Свой шаблон') addDynamicBlock('', '', true);
                    else addDynamicBlock(btn.dataset.field, '');
                    menu.classList.remove('active'); 
                };
            });
        }

        $('toggle-template-menu').onclick = (e) => {
            e.stopPropagation();
            $('template-menu').classList.toggle('active');
        };
    }

    if ($('add-link-btn')) $('add-link-btn').onclick = () => addLinkBlock({ text: '', type: 'external', url: '', targetId: '' });
    if ($('copy-link-btn')) $('copy-link-btn').onclick = async () => { 
        const input = $('share-link-input'); 
        input.select(); 
        try {
            await navigator.clipboard.writeText(input.value);
            alert('Ссылка скопирована!');
        } catch (err) {
            document.execCommand('copy'); // Фоллбэк для старых браузеров
            alert('Ссылка скопирована!');
        }
    };
    
    if ($('add-tag-btn')) $('add-tag-btn').onclick = () => { currentTagsArray.push(''); renderTags(); };
    if ($('open-tags-modal-btn')) $('open-tags-modal-btn').onclick = () => { renderSelectTagsModal(); $('select-tags-modal').classList.add('active'); };
    if ($('close-select-tags')) $('close-select-tags').onclick = () => $('select-tags-modal').classList.remove('active');
    if ($('select-tags-modal')) $('select-tags-modal').onclick = (e) => { if(e.target === $('select-tags-modal')) $('select-tags-modal').classList.remove('active'); };

       if ($('edit-gallery-file')) {
        $('edit-gallery-file').onchange = e => {
            const files = e.target.files; if(!files.length) return;
            // Используем функцию сжатия
            const promises = Array.from(files).map(f => resizeImage(f));
            Promise.all(promises).then(results => {
                const valid = results.filter(src => src && src.startsWith('data:image'));
                currentGalleryArray = currentGalleryArray.concat(valid);
                renderAdminGalleryStrip();
            }).catch(err => alert('Ошибка загрузки фото'));
            e.target.value = '';
        };
    }
}

function updateBulkDeleteBtn() {
    const checkboxes = document.querySelectorAll('.record-checkbox:checked');
    const btn = $('bulk-delete-btn');
    if (btn) btn.style.display = checkboxes.length > 0 ? 'block' : 'none';
}

function updateExistingTags() {
    const all = new Set();
    characters.forEach(c => { if(c.tags) c.tags.split(',').forEach(t => { if(t.trim()) all.add(t.trim()); }); });
    existingTags = Array.from(all);
}

function switchCategory(cat) {
    currentCategory = cat;
    document.querySelectorAll('.cat-tab').forEach(t => t.classList.toggle('active', t.dataset.cat === cat));
    $('list-title').textContent = 'Список: ' + categoryNames[cat] + 'ы';
    updateAdminList();
    clearForm();
}

function addDynamicBlock(label, value, isCustom = false) {
    const container = $('dynamic-fields-container');
    const plusBtnPlaceholder = $('plus-btn-placeholder');
    
    const wrapper = document.createElement('div');
    wrapper.className = 'field-row';

    const block = document.createElement('div');
    
    if (label === 'Основной текст') {
        wrapper.classList.add('main-text-block-wrapper');
        block.className = 'main-text-block';
        block.innerHTML = `
            <input type="text" class="dynamic-label" value="${label}" readonly>
            <textarea class="dynamic-val" placeholder="Введите текст..."></textarea>
            <button type="button" class="remove-block-btn" onclick="this.closest('.field-row').remove()">✖</button>
        `;
        if (value) block.querySelector('.dynamic-val').value = value;
        wrapper.appendChild(block);
    } else {
        block.className = 'dynamic-field-block';
        const labelAttr = isCustom ? '' : 'readonly';
        const placeholder = isCustom ? 'Свое название...' : label;
        
        block.innerHTML = `
            <input type="text" class="dynamic-label" value="${label}" placeholder="${placeholder}" ${labelAttr} style="${isCustom ? 'background:#fff;' : ''}">
            <input type="text" class="dynamic-val" placeholder="введите текст">
            <button type="button" class="remove-block-btn" onclick="this.closest('.field-row').remove()">✖</button>
        `;
        if (value) block.querySelector('.dynamic-val').value = value;
        wrapper.appendChild(block);
    }

    if (label === 'Основной текст') {
        container.insertBefore(wrapper, container.firstChild);
    } else if (plusBtnPlaceholder) {
        container.insertBefore(wrapper, plusBtnPlaceholder);
    } else {
        container.appendChild(wrapper);
    }
}

function addLinkBlock(linkData) {
    const container = $('links-list');
    const row = document.createElement('div');
    row.className = 'link-row';
    
    // Формируем список всех записей для выпадающего меню
    let optionsHTML = '<option value="">-- Выберите запись --</option>';
    characters.forEach(c => {
        // Пропускаем текущую запись (чтобы нельзя было сослаться на саму себя)
        const currentId = $('edit-id').value;
        if (c.id !== currentId) {
            const name = c.name || c.nickname || 'Без названия';
            optionsHTML += `<option value="${c.id}">${name} (${categoryNames[c.category || 'character']})</option>`;
        }
    });

    row.innerHTML = `
        <select class="link-type">
            <option value="external">Внеш</option>
            <option value="internal">ПИТП</option>
        </select>
        <input type="text" class="link-text" placeholder="Название" value="${linkData.text || ''}" style="flex-grow: 1;">
        
        <!-- Для внешних ссылок -->
        <input type="text" class="link-url" placeholder="URL" value="${linkData.type !== 'internal' ? (linkData.url || '') : ''}" style="flex-grow: 1; display: ${linkData.type === 'internal' ? 'none' : 'block'};">
        
        <!-- Для внутренних ссылок (выпадающий список) -->
        <select class="link-target-select" style="display: ${linkData.type === 'internal' ? 'block' : 'none'}; flex-grow: 1;">
            ${optionsHTML}
        </select>

        <button type="button" class="remove-link-btn" onclick="this.parentElement.remove()">✖</button>
    `;

    // Логика переключения полей
    const typeSelect = row.querySelector('.link-type');
    const urlInput = row.querySelector('.link-url');
    const targetSelect = row.querySelector('.link-target-select');

    // Жестко задаем тип ссылки при загрузке
    typeSelect.value = linkData.type || 'external';
    
    // Функция переключения
    const toggleLinkType = () => {
        if (typeSelect.value === 'internal') {
            urlInput.style.display = 'none';
            targetSelect.style.display = 'block';
        } else {
            urlInput.style.display = 'block';
            targetSelect.style.display = 'none';
        }
    };

    // Вызываем переключение сразу при создании
    toggleLinkType();

    // И вешаем на изменение
    typeSelect.onchange = toggleLinkType;

    // Устанавливаем сохраненное значение для селекта внутренней ссылки
    if (linkData.type === 'internal' && linkData.targetId) {
        targetSelect.value = linkData.targetId;
    }
    // Синхронизируем текст ссылки при выборе из списка
    targetSelect.onchange = (e) => {
        const selectedOpt = e.target.options[e.target.selectedIndex];
        const textInput = row.querySelector('.link-text');
        if (!textInput.value && selectedOpt.value) {
            // Убираем скобки с категорией из конца названия
            textInput.value = selectedOpt.text.split(' (')[0];
        }
    };

    container.appendChild(row);
}

function renderTags() {
    const container = $('tags-container');
    container.innerHTML = '';
    if (currentTagsArray.length === 0) return;

    currentTagsArray.forEach((tag, index) => {
        const div = document.createElement('div');
        div.className = 'tag-wrapper';
        
        const listId = `taglist-${index}`;
        let datalistHTML = `<datalist id="${listId}">`;
        existingTags.forEach(t => { if(t !== tag) datalistHTML += `<option value="${t}">`; });
        datalistHTML += `</datalist>`;

        div.innerHTML = `
            <span class="tag-hash">#</span>
            <input type="text" class="tag-input-field" list="${listId}" value="${tag}" placeholder="тег" onchange="updateTag(${index}, this.value)">
            <button class="remove-tag-btn" onclick="removeTag(${index})">✖</button>
            ${datalistHTML}
        `;
        container.appendChild(div);
    });
}

window.updateTag = (index, val) => {
    currentTagsArray[index] = val.trim();
    if (val.trim() !== '' && index === currentTagsArray.length - 1) renderTags();
};

window.removeTag = (index) => {
    currentTagsArray.splice(index, 1);
    renderTags(); 
};

function renderSelectTagsModal() {
    updateExistingTags();
    const list = $('select-tags-list');
    list.innerHTML = '';
    if (existingTags.length === 0) {
        list.innerHTML = '<span style="color:#666; padding: 10px;">База тегов пуста</span>';
        return;
    }
    existingTags.forEach(tag => {
        const div = document.createElement('div');
        div.className = 'modal-tag-item';
        div.innerHTML = `#${tag} +`;
        div.onclick = () => {
            if (!currentTagsArray.includes(tag)) {
                currentTagsArray.push(tag);
                renderTags();
            }
            $('select-tags-modal').classList.remove('active');
        };
        list.appendChild(div);
    });
}

function renderAdminGalleryStrip() {
    const strip = $('admin-gallery-strip');
    strip.innerHTML = '';
    currentGalleryArray.forEach((src, index) => {
        if (!src || src.length < 20) return;
        const div = document.createElement('div');
        div.className = 'admin-gallery-item';
        if (index === 0) div.classList.add('main-photo');
        div.draggable = true;
        div.innerHTML = `<img src="${src}"><button class="remove-gal-btn" onclick="removeGalleryImage(${index})">✖</button>`;
        
        div.ondragstart = (e) => { draggedPhotoIndex = index; e.dataTransfer.effectAllowed = 'move'; };
        div.ondragover = (e) => { e.preventDefault(); };
        div.ondrop = (e) => {
            e.preventDefault();
            if (draggedPhotoIndex === null) return;
            const movedItem = currentGalleryArray.splice(draggedPhotoIndex, 1)[0];
            currentGalleryArray.splice(index, 0, movedItem);
            draggedPhotoIndex = null;
            renderAdminGalleryStrip();
        };
        strip.appendChild(div);
    });
}

window.removeGalleryImage = (index) => { currentGalleryArray.splice(index, 1); renderAdminGalleryStrip(); };

function renderGlobalTags() {
    updateExistingTags();
    const list = $('global-tags-list');
    list.innerHTML = '';
    if (existingTags.length === 0) {
        list.innerHTML = '<span style="color:#666;">Тегов пока нет</span>';
        return;
    }
    existingTags.forEach(tag => {
        const div = document.createElement('div');
        div.className = 'modal-tag-item';
        div.innerHTML = `#${tag} ✖`;
        div.title = "Нажмите чтобы удалить тег у всех записей";
        div.onclick = () => deleteTagEverywhere(tag);
        list.appendChild(div);
    });
}

window.deleteTagEverywhere = (tagToDelete) => {
    if(!confirm(`Удалить тег #${tagToDelete} у ВСЕХ записей?`)) return;
    characters.forEach(c => {
        if(c.tags) {
            const tags = c.tags.split(',').map(t=>t.trim()).filter(t => t !== tagToDelete);
            c.tags = tags.join(', ');
        }
    });
    saveData();
    updateExistingTags();
    renderGlobalTags();
};

function updateAdminList() {
    const list = $('admin-list');
    list.innerHTML = '';
    const filtered = characters.filter(c => (c.category || 'character') === currentCategory);
    
    if (filtered.length === 0) {
        list.innerHTML = '<li style="text-align:center; color:#666;">В этой категории пока пусто</li>';
        updateBulkDeleteBtn();
        return;
    }

    filtered.forEach(c => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px;">
                <input type="checkbox" class="record-checkbox" value="${c.id}" onchange="updateBulkDeleteBtn()">
                <span>${c.name || c.nickname || 'Без названия'} <small style="color:#999;">(ID: ${c.id})</small></span>
            </div>
            <div style="display: flex; align-items: center; gap: 5px;">
                <button class="icon-btn" onclick="window.editChar('${c.id}')" title="Редактировать">✏️</button>
                <button class="icon-btn" onclick="window.delChar(event, '${c.id}')" title="Удалить">🗑</button>
            </div>`;
        list.appendChild(li);
    });
    
    if($('select-all-records')) $('select-all-records').checked = false;
    updateBulkDeleteBtn();
}

window.editChar = id => {
    const c = characters.find(x => x.id === id); if(!c) return;
    clearForm();
    
    $('edit-id').value = c.id;
    $('display-id').textContent = c.id;
    $('display-id').style.color = '#111';
    $('share-link-box').style.display = 'block';
    $('share-link-input').value = window.location.href.split('?')[0] + '?id=' + c.id;

    if (c.name) addDynamicBlock('Имя', c.name);
    if (c.nickname) addDynamicBlock('Кличка', c.nickname);
    
    (c.customFields||[]).forEach(f => {
        if (f.label.toLowerCase() === 'основной текст' || f.label.toLowerCase() === 'основная информация') {
            addDynamicBlock('Основной текст', f.value);
        } else {
            addDynamicBlock(f.label, f.value);
        }
    });

    currentGalleryArray = [];
    if (Array.isArray(c.gallery)) currentGalleryArray = [...c.gallery];
    else if (c.img) currentGalleryArray = [c.img];
    renderAdminGalleryStrip();

    $('links-list').innerHTML = '';
    (c.links || []).forEach(l => addLinkBlock(l));

    currentTagsArray = c.tags ? c.tags.split(',').map(t=>t.trim()).filter(Boolean) : [];
    renderTags();

    $('delete-char-btn').style.display = 'block';
    $('form-title').textContent = 'Редактировать: ' + (c.name || c.nickname || 'Без названия');
    $('edit-hidden').checked = !!c.hidden;
};

window.delChar = (e, id) => {
    e.stopPropagation();
    if(confirm('Удалить?')) {
        characters = characters.filter(c => c.id !== id);
        saveData(); updateAdminList(); clearForm();
    }
};

function saveForm() {
    const id = $('edit-id').value || Date.now().toString();
    
    const dynamicBlocks = document.querySelectorAll('.dynamic-field-block, .main-text-block');
    let name = ''; let nickname = ''; 
    const customFields = [];

    dynamicBlocks.forEach(block => {
        const labelInput = block.querySelector('.dynamic-label');
        const valInput = block.querySelector('.dynamic-val');
        if(!labelInput || !valInput) return;

        const label = labelInput.value.trim();
        const lowerLabel = label.toLowerCase();
        const value = valInput.value.trim();
        
        if (!label && value) return alert('Укажите название поля!');
        if (!label && !value) return;

        if (lowerLabel === 'имя') name = value;
        else if (lowerLabel === 'кличка') nickname = value;
        else customFields.push({ label: label, value: value });
    });

    if (!name && !nickname && customFields.length === 0 && currentGalleryArray.length === 0) {
        return alert('Заполните хотя бы одно поле (Имя, Кличка или добавьте фото)!');
    }

    const links = [];
    document.querySelectorAll('.link-row').forEach(row => {
        const type = row.querySelector('.link-type').value;
        const text = row.querySelector('.link-text').value.trim();
        const urlInput = row.querySelector('.link-url');
        const targetSelect = row.querySelector('.link-target-select');
        
        let url = '', targetId = '';
        if (type === 'internal') {
            targetId = targetSelect ? targetSelect.value : '';
        } else {
            url = urlInput.value.trim();
        }
        
        if (text && (url || targetId)) links.push({ type, text, url, targetId });
    });

    const cleanGallery = currentGalleryArray.filter(src => src && src.length > 20);
    const finalTags = currentTagsArray.filter(t => t !== '').join(', ');

    if (!name && !nickname) name = "Без названия";

    const char = {
        id, name, nickname,
        category: currentCategory,
        img: cleanGallery.length > 0 ? cleanGallery[0] : '',
        gallery: cleanGallery, 
        tags: finalTags,
        customFields: customFields, links: links, 
        hidden: $('edit-hidden').checked
    };

    const idx = characters.findIndex(c => c.id === id);
    if(idx > -1) characters[idx] = char; else characters.push(char);
    
    saveData(); updateAdminList(); updateExistingTags(); alert('Сохранено!');
    
    $('edit-id').value = id;
    $('display-id').textContent = id;
    $('display-id').style.color = '#111';
    $('share-link-box').style.display = 'block';
    $('share-link-input').value = window.location.href.split('?')[0] + '?id=' + id;
}

function clearForm() {
    ['edit-id'].forEach(id => { if($(id)) $(id).value = ''; });
    if($('edit-hidden')) $('edit-hidden').checked = false;
    
    const container = $('dynamic-fields-container');
    if (container) {
        const wrappers = container.querySelectorAll('.field-row');
        wrappers.forEach(w => {
            if(w.id !== 'plus-btn-placeholder') w.remove();
        });
    }

    if($('links-list')) $('links-list').innerHTML = '';
    
    currentGalleryArray = []; 
    renderAdminGalleryStrip();
    
    currentTagsArray = []; 
    renderTags();
    
    if($('delete-char-btn')) $('delete-char-btn').style.display = 'none';
    if($('share-link-box')) $('share-link-box').style.display = 'none';
    
    if($('display-id')) {
        $('display-id').textContent = '(новый)';
        $('display-id').style.color = '#d90000';
    }

    if($('form-title')) {
        $('form-title').textContent = 'Добавить: ' + categoryNames[currentCategory];
    }
}

function saveData() { localStorage.setItem('pip_characters', JSON.stringify(characters)); }
function loadData() { 
    const d = localStorage.getItem('pip_characters'); 
    if(d) { 
        try { 
            characters = JSON.parse(d); 
            let migrated = false;
            characters.forEach(c => {
                if (!c.category) { c.category = 'character'; migrated = true; }
            });
            if (migrated) saveData();
        } catch(e) {} 
    } 
}
function exportData() { const a = document.createElement('a'); a.href = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(characters)); a.download = 'characters.json'; a.click(); }
function importData(e) { const f = e.target.files[0]; if(!f) return; const r = new FileReader(); r.onload = ev => { try { characters = JSON.parse(ev.target.result); saveData(); updateAdminList(); updateExistingTags(); alert('Загружено'); } catch(err) { alert('Ошибка файла'); } }; r.readAsText(f); }

window.updateBulkDeleteBtn = updateBulkDeleteBtn;
// Поиск по клику на тег
window.searchByTag = (tag) => {
    showPage('main-page');
    const searchInput = $('search-input');
    searchInput.value = tag;
    // Вызываем событие ввода, чтобы поиск сработал
    searchInput.dispatchEvent(new Event('input'));
};

// Сжатие изображений (чтобы не забивать localStorage)
function resizeImage(file, maxWidth = 800, maxHeight = 800, quality = 0.7) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > maxWidth) {
                        height *= maxWidth / width;
                        width = maxWidth;
                    }
                } else {
                    if (height > maxHeight) {
                        width *= maxHeight / height;
                        height = maxHeight;
                    }
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.onerror = reject;
        };
        reader.onerror = reject;
    });
}