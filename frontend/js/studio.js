import { apiFetch } from './api.js';
import {
    clearFieldErrors,
    renderNavbar,
    requireCreatorAccess,
    showFieldErrors,
} from './auth.js';

// Route Guard: blokir akses langsung oleh tamu maupun role 'user'
if (!requireCreatorAccess()) {
    throw new Error('Unauthorized access to Creator Studio');
}

const form = document.getElementById('media-form');
const formHeading = document.getElementById('form-heading');
const submitBtn = document.getElementById('btn-submit-media');
const cancelEditBtn = document.getElementById('btn-cancel-edit');
const refreshBtn = document.getElementById('btn-refresh-studio');
const alertEl = document.getElementById('studio-alert');
const loadingEl = document.getElementById('studio-loading');
const tableBodyEl = document.getElementById('studio-table-body');
const paginationEl = document.getElementById('studio-pagination');
const typeSelect = document.getElementById('type');
const episodesInput = document.getElementById('episodes');
const fileInput = document.getElementById('file_path');
const previewBox = document.getElementById('preview-box');
const previewImg = document.getElementById('file-preview');

let editingId = null;
let currentPage = 1;

function showAlert(type, message) {
    alertEl.className = `alert alert-${type}`;
    alertEl.textContent = message;
    alertEl.classList.remove('hidden');
}

function hideAlert() {
    alertEl.classList.add('hidden');
    alertEl.textContent = '';
}

function setLoading(isLoading) {
    loadingEl.classList.toggle('hidden', !isLoading);
}

function syncEpisodesByType() {
    if (typeSelect.value === 'movie') {
        episodesInput.value = '1';
        episodesInput.readOnly = true;
    } else {
        episodesInput.readOnly = false;
    }
}

function resetFormMode() {
    editingId = null;
    form.reset();
    syncEpisodesByType();
    clearFieldErrors(form);
    formHeading.textContent = 'Tambah Konten Baru';
    submitBtn.textContent = 'Simpan Konten';
    cancelEditBtn.classList.add('hidden');
    previewBox.classList.add('hidden');
    previewImg.removeAttribute('src');
}

function enterEditMode(item) {
    editingId = item.id;
    clearFieldErrors(form);
    formHeading.textContent = `Edit Konten #${item.id}: ${item.title}`;
    submitBtn.textContent = 'Update Konten';
    cancelEditBtn.classList.remove('hidden');

    form.title.value = item.title ?? '';
    form.type.value = item.type ?? '';
    form.genre.value = item.genre ?? '';
    form.episodes.value = item.episodes ?? '';
    syncEpisodesByType();
    form.release_year.value = item.release_year ?? '';
    form.rating.value = item.rating ?? '';
    form.description.value = item.description ?? '';
    fileInput.value = '';

    if (item.file_url) {
        previewImg.src = item.file_url;
        previewBox.classList.remove('hidden');
    } else {
        previewBox.classList.add('hidden');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

typeSelect.addEventListener('change', syncEpisodesByType);

fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) {
        previewImg.src = URL.createObjectURL(file);
        previewBox.classList.remove('hidden');
    } else if (!editingId) {
        previewBox.classList.add('hidden');
    }
});

cancelEditBtn.addEventListener('click', resetFormMode);

function buildFormData() {
    const formData = new FormData(form);

    // Jika tidak memilih file baru, hapus key file_path agar tidak memicu validasi file kosong
    if (!fileInput.files || fileInput.files.length === 0) {
        formData.delete('file_path');
    }

    if (editingId !== null) {
        // Method spoofing Laravel agar multipart/form-data terbaca oleh PHP pada route PATCH
        formData.append('_method', 'PATCH');
    }

    return formData;
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFieldErrors(form);
    hideAlert();

    const isEdit = editingId !== null;
    submitBtn.disabled = true;
    submitBtn.textContent = isEdit ? 'Memperbarui...' : 'Menyimpan...';

    try {
        const formData = buildFormData();
        const endpoint = isEdit ? `/creator/media/${editingId}` : '/creator/media';

        const res = await apiFetch(endpoint, {
            method: 'POST',
            body: formData,
        });

        const savedTitle = res?.data?.title || form.title.value;
        resetFormMode();
        showAlert(
            'success',
            isEdit
                ? `Konten "${savedTitle}" berhasil diperbarui.`
                : `Konten "${savedTitle}" berhasil ditambahkan.`
        );
        await loadStudioMedia(currentPage, false);
    } catch (error) {
        if (error.status === 422 && error.body?.errors) {
            showFieldErrors(form, error.body.errors);
        } else if (error.status === 403) {
            showAlert('error', 'Akses ditolak (403): Anda tidak memiliki izin Creator untuk mengelola konten.');
        } else if (error.status !== 401) {
            showAlert('error', error.message || 'Terjadi kesalahan saat menyimpan konten.');
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = editingId !== null ? 'Update Konten' : 'Simpan Konten';
    }
});

async function deleteMedia(item, btn) {
    const confirmed = window.confirm(`Yakin ingin menghapus "${item.title}"? Tindakan ini tidak dapat dibatalkan.`);
    if (!confirmed) return;

    btn.disabled = true;
    const originalText = btn.textContent;
    btn.textContent = 'Menghapus...';

    try {
        const res = await apiFetch(`/creator/media/${item.id}`, {
            method: 'DELETE',
        });

        if (editingId === item.id) {
            resetFormMode();
        }

        showAlert('success', res?.message || 'Media berhasil dihapus.');
        await loadStudioMedia(currentPage, false);
    } catch (error) {
        if (error.status === 403) {
            showAlert('error', 'Akses ditolak (403): Hanya creator yang boleh menghapus konten.');
        } else if (error.status === 404) {
            showAlert('error', 'Konten tidak ditemukan (404), mungkin sudah dihapus sebelumnya.');
            await loadStudioMedia(currentPage, false);
        } else if (error.status !== 401) {
            showAlert('error', error.message || 'Gagal menghapus konten.');
        }
        btn.disabled = false;
        btn.textContent = originalText;
    }
}

function renderRows(items) {
    tableBodyEl.innerHTML = '';

    if (items.length === 0) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 5;
        td.textContent = 'Belum ada data konten.';
        td.style.color = 'var(--text-muted)';
        tr.appendChild(td);
        tableBodyEl.appendChild(tr);
        return;
    }

    items.forEach((item) => {
        const tr = document.createElement('tr');

        const tdCover = document.createElement('td');
        if (item.file_url) {
            const link = document.createElement('a');
            link.href = item.file_url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';

            const img = document.createElement('img');
            img.src = item.file_url;
            img.alt = item.title;
            img.className = 'table-thumb';
            link.appendChild(img);
            tdCover.appendChild(link);
        } else {
            tdCover.textContent = '-';
            tdCover.style.color = 'var(--text-muted)';
        }
        tr.appendChild(tdCover);

        const tdTitle = document.createElement('td');
        const strong = document.createElement('strong');
        strong.textContent = item.title;
        tdTitle.appendChild(strong);
        if (item.release_year) {
            const yr = document.createElement('div');
            yr.style.fontSize = '0.78rem';
            yr.style.color = 'var(--text-muted)';
            yr.textContent = `${item.release_year} • ${item.episodes ?? 1} eps`;
            tdTitle.appendChild(yr);
        }
        tr.appendChild(tdTitle);

        const tdMeta = document.createElement('td');
        tdMeta.textContent = `${item.type} — ${item.genre}`;
        tr.appendChild(tdMeta);

        const tdRating = document.createElement('td');
        tdRating.textContent = `★ ${item.rating ?? 0}`;
        tr.appendChild(tdRating);

        const tdActions = document.createElement('td');
        const actionWrap = document.createElement('div');
        actionWrap.className = 'media-actions';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn btn-secondary btn-sm';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', () => enterEditMode(item));

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-danger btn-sm';
        delBtn.textContent = 'Hapus';
        delBtn.addEventListener('click', () => deleteMedia(item, delBtn));

        actionWrap.appendChild(editBtn);
        actionWrap.appendChild(delBtn);
        tdActions.appendChild(actionWrap);
        tr.appendChild(tdActions);

        tableBodyEl.appendChild(tr);
    });
}

function renderPagination(meta) {
    paginationEl.innerHTML = '';
    if (!meta || meta.last_page <= 1) return;

    if (meta.current_page > 1) {
        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'btn btn-secondary btn-sm';
        prevBtn.textContent = '← Sebelumnya';
        prevBtn.addEventListener('click', () => loadStudioMedia(meta.current_page - 1));
        paginationEl.appendChild(prevBtn);
    }

    const info = document.createElement('span');
    info.className = 'tag';
    info.textContent = `Hal ${meta.current_page}/${meta.last_page}`;
    paginationEl.appendChild(info);

    if (meta.current_page < meta.last_page) {
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'btn btn-secondary btn-sm';
        nextBtn.textContent = 'Berikutnya →';
        nextBtn.addEventListener('click', () => loadStudioMedia(meta.current_page + 1));
        paginationEl.appendChild(nextBtn);
    }
}

async function loadStudioMedia(page = 1, clearNotice = true) {
    currentPage = page;
    if (clearNotice) hideAlert();
    setLoading(true);

    try {
        const res = await apiFetch(`/creator/media?page=${page}`);
        renderRows(res?.data || []);
        renderPagination(res?.meta);
    } catch (error) {
        if (error.status === 403) {
            showAlert('error', 'Akses ditolak (403): Halaman ini hanya dapat diakses oleh role creator.');
        } else if (error.status !== 401) {
            showAlert('error', `Gagal memuat data Creator Studio: ${error.message}`);
        }
    } finally {
        setLoading(false);
    }
}

refreshBtn.addEventListener('click', () => loadStudioMedia(currentPage));

syncEpisodesByType();
renderNavbar();
loadStudioMedia(1);
