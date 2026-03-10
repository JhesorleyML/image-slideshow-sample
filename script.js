document.addEventListener('DOMContentLoaded', () => {
    const photoDisplay = document.getElementById('photo-display');
    const dropArea = document.getElementById('drop-area');
    const fileInput = document.getElementById('file-input');
    const loadSamplesBtn = document.getElementById('load-samples');
    const modeSelect = document.getElementById('mode-select');
    const themeSelect = document.getElementById('theme-select');
    const configPanel = document.getElementById('config-panel');
    const commandBar = document.getElementById('command-bar');
    const commandInput = document.getElementById('command-input');
    const commandOptions = document.getElementById('command-options');
    const photoList = document.getElementById('photo-list');
    const configToggle = document.getElementById('config-toggle');
    const themeLink = document.getElementById('theme-css');

    let photos = [];
    let currentIndex = 0;
    let mode = 'manual'; // manual, auto, random
    let currentTheme = 'A';
    let slideshowInterval = null;

    // --- CONFIG TOGGLE ---
    configToggle.addEventListener('click', () => {
        configToggle.classList.toggle('open');
        configPanel.classList.toggle('open');
    });

    // --- PHOTO LOADING ---

    async function loadSamplePhotos() {
        try {
            const response = await fetch('images/samples.json');
            const filenames = await response.json();
            filenames.forEach(filename => {
                addPhoto(`images/${filename}`, filename);
            });
        } catch (error) {
            console.error('Error loading sample photos:', error);
            alert('Could not load sample photos. Make sure images/samples.json exists.');
        }
    }

    function getCaption(filename) {
        // remove extension
        let name = filename.substring(0, filename.lastIndexOf('.')) || filename;
        // replace slugs (- and _) with spaces
        name = name.replace(/[-_]/g, ' ');
        // capitalize
        return name.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    }

    function addPhoto(src, name) {
        photos.push({ src, name, caption: getCaption(name) });
        updatePhotoList();
        if (photos.length === 1) {
            showPhoto(0);
        }
        dropArea.classList.add('hidden');
        configToggle.classList.remove('hidden');
    }

    function updatePhotoList() {
        photoList.innerHTML = '';
        photos.forEach((photo, index) => {
            const div = document.createElement('div');
            div.className = 'sort-item';
            div.draggable = true;
            div.textContent = photo.caption;
            div.dataset.index = index;
            div.addEventListener('dragstart', handleDragStart);
            div.addEventListener('dragover', handleDragOver);
            div.addEventListener('drop', handleDrop);
            photoList.appendChild(div);
        });
    }

    let dragSrcEl = null;
    function handleDragStart(e) {
        dragSrcEl = this;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', this.innerHTML);
    }

    function handleDragOver(e) {
        if (e.preventDefault) e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        return false;
    }

    function handleDrop(e) {
        if (e.stopPropagation) e.stopPropagation();
        if (dragSrcEl !== this) {
            const fromIndex = parseInt(dragSrcEl.dataset.index);
            const toIndex = parseInt(this.dataset.index);
            const photo = photos.splice(fromIndex, 1)[0];
            photos.splice(toIndex, 0, photo);
            updatePhotoList();
            showPhoto(0);
        }
        return false;
    }

    // --- DISPLAY LOGIC ---

    let lastTheme = 'A';

    function showPhoto(index) {
        if (photos.length === 0) return;
        
        // Clear display if we switched themes or if not in Theme D
        if (currentTheme !== lastTheme || currentTheme !== 'D') {
            photoDisplay.innerHTML = '';
        }
        lastTheme = currentTheme;

        currentIndex = index;
        const photo = photos[index];
        
        // If Theme E, add the NEXT photo behind the current one
        if (currentTheme === 'E') {
            photoDisplay.innerHTML = ''; // Theme E needs clean slate for its bg logic
            const nextIndex = (index + 1) % photos.length;
            const nextPhoto = photos[nextIndex];
            const bgItem = document.createElement('div');
            bgItem.className = 'photo-item theme-e-bg';
            bgItem.style.display = 'flex';
            const bgImg = document.createElement('img');
            bgImg.src = nextPhoto.src;
            bgItem.appendChild(bgImg);
            photoDisplay.appendChild(bgItem);
        }

        const item = document.createElement('div');
        item.className = 'photo-item active';

        // Theme-specific modifications
        if (currentTheme === 'D') {
            const rot = Math.random() * 10 - 5;
            item.style.transform = `translate(-50%, -50%) rotate(${rot}deg)`;
            // Ensure newer photos are on top
            item.style.zIndex = photoDisplay.children.length + 1;
        }

        // Special split for Theme E
        if (currentTheme === 'E') {
            item.classList.add('theme-e-split');
            
            // Create two identical door containers
            const leftDoor = document.createElement('div');
            leftDoor.className = 'door left';
            const rightDoor = document.createElement('div');
            rightDoor.className = 'door right';
            
            // Both doors get the EXACT same image
            const leftImg = document.createElement('img');
            leftImg.src = photo.src;
            const rightImg = document.createElement('img');
            rightImg.src = photo.src;
            
            leftDoor.appendChild(leftImg);
            rightDoor.appendChild(rightImg);
            
            item.appendChild(leftDoor);
            item.appendChild(rightDoor);
        } else {
            const img = document.createElement('img');
            img.src = photo.src;
            item.appendChild(img);
        }

        if (currentTheme !== 'E') {
            const caption = document.createElement('div');
            caption.className = 'caption';
            if (currentTheme === 'C') {
                photo.caption.split(' ').forEach((word, i) => {
                    const span = document.createElement('span');
                    span.textContent = word + ' ';
                    span.style.animationDelay = `${(i + 1) * 300}ms`;
                    caption.appendChild(span);
                });
            } else {
                caption.textContent = photo.caption;
            }
            item.appendChild(caption);
        }

        photoDisplay.appendChild(item);
    }

    function nextPhoto() {
        if (mode === 'random') {
            showPhoto(Math.floor(Math.random() * photos.length));
        } else {
            showPhoto((currentIndex + 1) % photos.length);
        }
    }

    function prevPhoto() {
        showPhoto((currentIndex - 1 + photos.length) % photos.length);
    }

    // --- OPERATING MODES ---

    function startSlideshow() {
        clearInterval(slideshowInterval);
        if (mode === 'auto' || mode === 'random') {
            slideshowInterval = setInterval(nextPhoto, 5000);
        }
    }

    modeSelect.addEventListener('change', (e) => {
        mode = e.target.value;
        startSlideshow();
    });

    themeSelect.addEventListener('change', (e) => {
        setTheme(e.target.value);
    });

    function setTheme(t) {
        currentTheme = t;
        themeLink.href = `css/theme${t}.css`;
        showPhoto(currentIndex);
    }

    // --- INPUT EVENTS ---

    dropArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropArea.classList.add('highlight');
    });

    dropArea.addEventListener('dragleave', () => {
        dropArea.classList.remove('highlight');
    });

    dropArea.addEventListener('drop', (e) => {
        e.preventDefault();
        dropArea.classList.remove('highlight');
        const files = e.dataTransfer.files;
        handleFiles(files);
    });

    fileInput.addEventListener('change', (e) => {
        handleFiles(e.target.files);
    });

    function handleFiles(files) {
        Array.from(files).forEach(file => {
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    addPhoto(e.target.result, file.name);
                };
                reader.readAsDataURL(file);
            }
        });
    }

    loadSamplesBtn.addEventListener('click', () => {
        loadSamplePhotos();
    });

    document.addEventListener('keydown', (e) => {
        if (commandBar.classList.contains('hidden')) {
            if (mode === 'manual') {
                if (e.key === 'ArrowRight') nextPhoto();
                if (e.key === 'ArrowLeft') prevPhoto();
            }
            if (e.key === 'f') { // Fullscreen shortcut
                toggleFullscreen();
            }
        }

        // Command Bar Shortcuts
        if ((e.ctrlKey && e.key === 'k') || e.key === '/') {
            e.preventDefault();
            showCommandBar();
        }
        if (e.key === 'Escape') {
            hideCommandBar();
        }
    });

    function toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            }
        }
    }

    // --- COMMAND BAR ---

    const commands = [
        { label: 'Change to manual control mode', action: () => { mode = 'manual'; modeSelect.value = 'manual'; startSlideshow(); } },
        { label: 'Change to auto-playing mode', action: () => { mode = 'auto'; modeSelect.value = 'auto'; startSlideshow(); } },
        { label: 'Change to random playing mode', action: () => { mode = 'random'; modeSelect.value = 'random'; startSlideshow(); } },
        { label: 'Switch to theme A', action: () => { setTheme('A'); themeSelect.value = 'A'; } },
        { label: 'Switch to theme B', action: () => { setTheme('B'); themeSelect.value = 'B'; } },
        { label: 'Switch to theme C', action: () => { setTheme('C'); themeSelect.value = 'C'; } },
        { label: 'Switch to theme D', action: () => { setTheme('D'); themeSelect.value = 'D'; } },
        { label: 'Switch to theme E', action: () => { setTheme('E'); themeSelect.value = 'E'; } },
        { label: 'Switch to theme F', action: () => { setTheme('F'); themeSelect.value = 'F'; } }
    ];

    let selectedCommandIndex = 0;

    function showCommandBar() {
        commandBar.classList.remove('hidden');
        commandInput.focus();
        renderCommandOptions();
    }

    function hideCommandBar() {
        commandBar.classList.add('hidden');
        commandInput.value = '';
    }

    function renderCommandOptions() {
        const query = commandInput.value.toLowerCase();
        const filtered = commands.filter(c => c.label.toLowerCase().includes(query));
        commandOptions.innerHTML = '';
        filtered.forEach((c, i) => {
            const li = document.createElement('li');
            li.textContent = c.label;
            if (i === selectedCommandIndex) li.classList.add('selected');
            li.addEventListener('click', () => {
                c.action();
                hideCommandBar();
            });
            commandOptions.appendChild(li);
        });
    }

    commandInput.addEventListener('input', () => {
        selectedCommandIndex = 0;
        renderCommandOptions();
    });

    commandInput.addEventListener('keydown', (e) => {
        const items = commandOptions.querySelectorAll('li');
        if (e.key === 'ArrowDown') {
            selectedCommandIndex = (selectedCommandIndex + 1) % items.length;
            renderCommandOptions();
        } else if (e.key === 'ArrowUp') {
            selectedCommandIndex = (selectedCommandIndex - 1 + items.length) % items.length;
            renderCommandOptions();
        } else if (e.key === 'Enter') {
            const filtered = commands.filter(c => c.label.toLowerCase().includes(commandInput.value.toLowerCase()));
            if (filtered[selectedCommandIndex]) {
                filtered[selectedCommandIndex].action();
                hideCommandBar();
            }
        }
    });
});
