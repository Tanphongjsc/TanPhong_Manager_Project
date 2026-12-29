// Thông báo và hộp xác nhận dùng chung cho 4 trang Dịch vụ điện nước (thay alert/confirm của trình duyệt).
const DichVuUI = (() => {
    const FLASH_KEY = 'dichvu_flash';

    // AppUtils chèn nội dung dưới dạng HTML, nên phải escape dữ liệu từ server hoặc người dùng nhập.
    const escapeHtml = (value) => {
        const div = document.createElement('div');
        div.textContent = String(value ?? '');
        return div.innerHTML.replace(/"/g, '&quot;'); // dùng được cả trong thuộc tính HTML
    };

    function notify(message, type = 'info') {
        const isSuccess = type === 'success';
        AppUtils.Notify.show(escapeHtml(message), type, { duration: isSuccess ? 3500 : 6000 });
        document.querySelector('.app-notification')?.setAttribute('role', isSuccess ? 'status' : 'alert');
    }

    // Dùng khi trang tải lại ngay sau thao tác: thông báo hiện ở lần tải kế tiếp.
    function notifyAfterReload(message, type = 'success') {
        sessionStorage.setItem(FLASH_KEY, JSON.stringify({ message, type }));
    }

    function confirmDelete(message, onConfirm) {
        if (document.getElementById('global-confirm-modal')) return;
        let confirmed = false; // Hộp thoại đóng dần trong 300ms, chặn bấm đúp gửi 2 yêu cầu
        AppUtils.Modal.showConfirm({
            title: 'Xác nhận xóa',
            message: escapeHtml(message),
            confirmText: 'Xóa',
            type: 'danger',
            onConfirm: () => {
                if (confirmed) return;
                confirmed = true;
                onConfirm();
            }
        });
        document.querySelector('#global-confirm-modal #modal-confirm').focus();
    }

    // Esc đóng hộp xác nhận trước, không để phím tắt Esc của trang chạy cùng lúc.
    window.addEventListener('keydown', (e) => {
        const modal = document.getElementById('global-confirm-modal');
        if (e.key !== 'Escape' || !modal) return;
        e.stopPropagation();
        modal.querySelector('#modal-cancel').click();
    }, true);

    document.addEventListener('DOMContentLoaded', () => {
        const flash = sessionStorage.getItem(FLASH_KEY);
        if (!flash) return;
        sessionStorage.removeItem(FLASH_KEY);
        const { message, type } = JSON.parse(flash);
        notify(message, type);
    });

    return { escapeHtml, notify, notifyAfterReload, confirmDelete };
})();
