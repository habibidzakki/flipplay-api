import { apiFetch } from './api.js';
import { getSession, renderNavbar } from './auth.js';

const mediaGridEl = document.getElementById('media-grid');
const loadingEl = document.getElementById('loading-indicator');
const bannerEl = document.getElementById('status-banner');
const paginationEl = document.getElementById('pagination');
const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const resetSearchBtn = document.getElementById('btn-reset-search');
const checkMeBtn = document.getElementById('btn-check-me');

let currentPage = 1;
let currentSearch = '';
let userCollectionIds = new Set();

function showBanner(type, message) {
    bannerEl.className = `alert alert-${type}`;
    bannerEl.textContent = message;
    bannerEl.classList.remove('hidden');
}

function hideBanner() {
    bannerEl.classList.add('hidden');
    bannerEl.textContent = '';
}

function setLoading(isLoading) {
    loadingEl.classList.toggle('hidden', !isLoading);
}

async function loadUserCollectionIds() {
    const { token, id } = getSession();
    userCollectionIds = new Set();

    if (!token || !id) {
        return;
    }

    try {
        const res = await apiFetch(`/users/${id}`);
        const items = res?.data?.media || [];
        items.forEach((m) => userCollectionIds.add(m.id));
    } catch {
        // 401 ditangani global di apiFetch; error lain diabaikan agar katalog publik tetap tampil.
    }
}

function createMediaCard(item) {
    const card = document.createElement('article');
    card.className = 'media-card';

    if (item.file_url) {
        const img = document.createElement('img');
        img.className = 'media-thumb';
        img.src = item.file_url;
        img.alt = item.title || 'Cover FlipPlay';
        img.loading = 'lazy';
        card.appendChild(img);
    } else {
        const placeholder = document.createElement('div');
        placeholder.className = 'media-thumb-placeholder';
        placeholder.textContent = 'Belum ada cover gambar';
        card.appendChild(placeholder);
    }

    const body = document.createElement('div');
    body.className = 'media-body';

    const title = document.createElement('h2');
    title.className = 'media-title';
    title.textContent = item.title;
    body.appendChild(title);

    const meta = document.createElement('div');
    meta.className = 'media-meta';

    const typeTag = document.createElement('span');
    typeTag.className = 'tag';
    typeTag.textContent = item.type;
    meta.appendChild(typeTag);

    const genreTag = document.createElement('span');
    genreTag.className = 'tag';
    genreTag.textContent = item.genre;
    meta.appendChild(genreTag);

    if (item.release_year) {
        const yearTag = document.createElement('span');
        yearTag.className = 'tag';
        yearTag.textContent = String(item.release_year);
        meta.appendChild(yearTag);
    }

    if (item.episodes) {
        const epTag = document.createElement('span');
        epTag.className = 'tag';
        epTag.textContent = `${item.episodes} eps`;
        meta.appendChild(epTag);
    }

    const ratingTag = document.createElement('span');
    ratingTag.className = 'tag tag-rating';
    ratingTag.textContent = `★ ${item.rating ?? 0}`;
    meta.appendChild(ratingTag);

    body.appendChild(meta);

    const desc = document.createElement('p');
    desc.className = 'media-desc';
    desc.textContent = item.description || 'Tidak ada deskripsi.';
    body.appendChild(desc);

    const actions = document.createElement('div');
    actions.className = 'media-actions';

    if (item.file_url) {
        const fileLink = document.createElement('a');
        fileLink.href = item.file_url;
        fileLink.target = '_blank';
        fileLink.rel = 'noopener noreferrer';
        fileLink.className = 'btn btn-secondary btn-sm';
        fileLink.textContent = 'Buka Gambar';
        actions.appendChild(fileLink);
    }

    const { token, id: userId } = getSession();
    if (token && userId) {
        const inCollection = userCollectionIds.has(item.id);
        const colBtn = document.createElement('button');
        colBtn.type = 'button';
        colBtn.className = inCollection ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm';
        colBtn.textContent = inCollection ? 'Hapus Koleksi' : '+ Koleksi';
        colBtn.addEventListener('click', () => toggleCollection(item.id, inCollection, colBtn));
        actions.appendChild(colBtn);
    }

    if (actions.children.length > 0) {
        body.appendChild(actions);
    }

    card.appendChild(body);
    return card;
}

async function toggleCollection(mediaId, isCurrentlySaved, btn) {
    const { id: userId } = getSession();
    if (!userId) return;

    btn.disabled = true;
    const originalText = btn.textContent;
    btn.textContent = 'Memproses...';

    try {
        if (isCurrentlySaved) {
            const res = await apiFetch(`/users/${userId}/collection/${mediaId}`, {
                method: 'DELETE',
            });
            userCollectionIds.delete(mediaId);
            showBanner('success', res?.message || 'Media dihapus dari koleksi.');
        } else {
            const res = await apiFetch(`/users/${userId}/collection`, {
                method: 'POST',
                body: JSON.stringify({ media_id: mediaId }),
            });
            userCollectionIds.add(mediaId);
            showBanner('success', res?.message || 'Media ditambahkan ke koleksi.');
        }
        await loadMedia(currentPage, currentSearch, false);
    } catch (error) {
        showBanner('error', error.message || 'Gagal memperbarui koleksi.');
        btn.disabled = false;
        btn.textContent = originalText;
    }
}

function renderPagination(meta) {
    paginationEl.innerHTML = '';
    if (!meta || meta.last_page <= 1) return;

    if (meta.current_page > 1) {
        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'btn btn-secondary btn-sm';
        prevBtn.textContent = '← Sebelumnya';
        prevBtn.addEventListener('click', () => loadMedia(meta.current_page - 1, currentSearch));
        paginationEl.appendChild(prevBtn);
    }

    const info = document.createElement('span');
    info.className = 'tag';
    info.textContent = `Halaman ${meta.current_page} dari ${meta.last_page} (${meta.total} konten)`;
    paginationEl.appendChild(info);

    if (meta.current_page < meta.last_page) {
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'btn btn-secondary btn-sm';
        nextBtn.textContent = 'Berikutnya →';
        nextBtn.addEventListener('click', () => loadMedia(meta.current_page + 1, currentSearch));
        paginationEl.appendChild(nextBtn);
    }
}

async function loadMedia(page = 1, search = '', clearNotice = true) {
    currentPage = page;
    currentSearch = search;
    if (clearNotice) hideBanner();
    setLoading(true);

    const params = new URLSearchParams({ page: String(page) });
    if (search.trim()) {
        params.set('search', search.trim());
    }

    try {
        await loadUserCollectionIds();
        const result = await apiFetch(`/media?${params.toString()}`);
        const items = result?.data || [];

        mediaGridEl.innerHTML = '';
        if (items.length === 0) {
            showBanner('info', 'Konten FlipPlay tidak ditemukan.');
        } else {
            items.forEach((item) => mediaGridEl.appendChild(createMediaCard(item)));
        }

        renderPagination(result?.meta);
    } catch (error) {
        showBanner('error', `Gagal memuat katalog: ${error.message}`);
    } finally {
        setLoading(false);
    }
}

searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    loadMedia(1, searchInput.value);
});

resetSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    loadMedia(1, '');
});

if (checkMeBtn) {
    checkMeBtn.addEventListener('click', async () => {
        checkMeBtn.disabled = true;
        const originalText = checkMeBtn.textContent;
        checkMeBtn.textContent = 'Mengecek...';

        try {
            const res = await apiFetch('/auth/me');
            const user = res?.user;
            showBanner('success', `Sesi aktif: ${user?.name} (${user?.email}) — role: ${user?.role}`);
        } catch (error) {
            if (error.status !== 401) {
                showBanner('error', error.message);
            }
        } finally {
            checkMeBtn.disabled = false;
            checkMeBtn.textContent = originalText;
        }
    });
}

renderNavbar();
loadMedia(1, '');
