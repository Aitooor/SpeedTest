import React from 'react';

interface ToastNotificationProps {
    title: string;
    message: string;
    onClose: () => void;
}

const ToastNotification: React.FC<ToastNotificationProps> = ({ title, message, onClose }) => {
    return (
        <div className="toast-notification" role="status" aria-live="polite">
            <div className="toast-accent" aria-hidden="true" />
            <div className="toast-copy">
                <p className="toast-title">{title}</p>
                <p className="toast-message">{message}</p>
            </div>
            <button className="toast-close" onClick={onClose} type="button" aria-label="Cerrar notificacion">
                ×
            </button>
        </div>
    );
};

export default ToastNotification;