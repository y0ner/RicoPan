import React from 'react'
import { useRicoPan } from '../context/RicoPanContext'

// Configuración de estilos por tipo (success/error/warning/info)
const TYPE_STYLES = {
  error: {
    iconWrap: 'bg-rose-50 text-rose-600',
    icon: '✕',
    iconPulse: 'animate-pulse',
    primaryBtn: 'bg-rose-600 hover:bg-rose-700 text-white',
    accent: 'rose'
  },
  warning: {
    iconWrap: 'bg-amber-50 text-amber-600',
    icon: '⚠',
    iconPulse: '',
    primaryBtn: 'bg-amber-500 hover:bg-amber-600 text-white',
    accent: 'amber'
  },
  info: {
    iconWrap: 'bg-blue-50 text-blue-600',
    icon: 'ℹ',
    iconPulse: '',
    primaryBtn: 'bg-blue-600 hover:bg-blue-700 text-white',
    accent: 'blue'
  },
  success: {
    iconWrap: 'bg-emerald-50 text-emerald-600',
    icon: '✓',
    iconPulse: '',
    primaryBtn: 'bg-orange-600 hover:bg-orange-700 text-white',
    accent: 'emerald'
  }
}

function ModalShell({ type, title, message, onClose, children }) {
  const style = TYPE_STYLES[type] || TYPE_STYLES.success

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-4 animate-fade-in">
      {/* Backdrop overlay */}
      <div
        className="absolute inset-0 bg-stone-900/40 backdrop-blur-xs"
        onClick={onClose}
      ></div>

      {/* Modal Container — mismo estilo que tarjetas de la app: rounded-[2rem], border-stone-100, shadow-2xl */}
      <div className="relative bg-white w-full max-w-sm rounded-[2rem] border border-stone-100 p-6 shadow-2xl animate-scale-up flex flex-col items-center text-center space-y-4">
        {/* Icon Banner */}
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-sm ${style.iconWrap} ${style.iconPulse}`}>
          {style.icon}
        </div>

        {/* Title & Description */}
        <div className="space-y-1.5 w-full">
          <h3 className="text-lg font-black text-stone-900 leading-snug">
            {title}
          </h3>
          <p className="text-xs text-stone-500 font-semibold whitespace-pre-wrap leading-relaxed px-2">
            {message}
          </p>
        </div>

        {children}
      </div>
    </div>
  )
}

export default function AlertModal() {
  const { alertModal, setAlertModal, confirmModal, setConfirmModal } = useRicoPan()

  return (
    <>
      {/* =========== ALERTA (alert) =========== */}
      {alertModal.show && (
        <ModalShell
          type={alertModal.type}
          title={alertModal.title}
          message={alertModal.message}
          onClose={() => setAlertModal(prev => ({ ...prev, show: false }))}
        >
          <button
            onClick={() => setAlertModal(prev => ({ ...prev, show: false }))}
            className={`w-full py-3.5 rounded-2xl text-xs font-bold shadow-md transition-all cursor-pointer ${
              (TYPE_STYLES[alertModal.type] || TYPE_STYLES.success).primaryBtn
            }`}
          >
            Entendido
          </button>
        </ModalShell>
      )}

      {/* =========== CONFIRMACIÓN (confirm) =========== */}
      {confirmModal.show && (
        <ModalShell
          type={confirmModal.type}
          title={confirmModal.title}
          message={confirmModal.message}
          onClose={() => {
            if (confirmModal.resolve) confirmModal.resolve(false)
            setConfirmModal(prev => ({ ...prev, show: false, resolve: null }))
          }}
        >
          <div className="grid grid-cols-2 gap-2 w-full">
            <button
              onClick={() => {
                if (confirmModal.resolve) confirmModal.resolve(false)
                setConfirmModal(prev => ({ ...prev, show: false, resolve: null }))
              }}
              className="py-3.5 rounded-2xl text-xs font-bold bg-stone-100 hover:bg-stone-200 text-stone-700 transition-all cursor-pointer"
            >
              {confirmModal.cancelText}
            </button>
            <button
              onClick={() => {
                if (confirmModal.resolve) confirmModal.resolve(true)
                setConfirmModal(prev => ({ ...prev, show: false, resolve: null }))
              }}
              className={`py-3.5 rounded-2xl text-xs font-bold shadow-md transition-all cursor-pointer ${
                (TYPE_STYLES[confirmModal.type] || TYPE_STYLES.warning).primaryBtn
              }`}
            >
              {confirmModal.confirmText}
            </button>
          </div>
        </ModalShell>
      )}
    </>
  )
}