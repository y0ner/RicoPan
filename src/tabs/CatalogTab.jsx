import React from 'react'
import { useRicoPan } from '../context/RicoPanContext'

export default function CatalogTab() {
  const {
    activeTab, setActiveTab,
    panes,
    newBreadName, setNewBreadName,
    newBreadPriceSeller, setNewBreadPriceSeller,
    newBreadPriceStore, setNewBreadPriceStore,
    newBreadPhoto, setNewBreadPhoto,
    breadSubmitLoading,
    editingBreadId, setEditingBreadId,
    editBreadName, setEditBreadName,
    editBreadPriceSeller, setEditBreadPriceSeller,
    editBreadPriceStore, setEditBreadPriceStore,
    editBreadPhoto, setEditBreadPhoto,
    handleImageChange, handleSaveBread, handleUpdateBread, handleDeleteBread,
    getBreadMetadata, formatPrice
  } = useRicoPan()

  return (
    <section className="space-y-5 animate-fade-in">
      {/* =================== TAB: AGREGAR PAN (AÑADIR) =================== */}
      {activeTab === 'add_bread' && (
        <form onSubmit={handleSaveBread} className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-4 animate-fade-in">
          <h3 className="text-sm font-bold text-stone-850 border-b border-stone-100 pb-3">Registrar Producto de Panadería</h3>
          
          {/* Foto del Pan - Selección de Cámara o Galería */}
          <div>
            <label className="block text-xs font-bold text-stone-500 mb-1.5">Foto del Pan</label>

            {/* Input dedicado para tomar foto (cámara) */}
            <input
              type="file"
              id="dedicated-photo-input"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleImageChange(e, false)}
              className="hidden"
            />
            {/* Input dedicado para subir imagen (galería / archivos) */}
            <input
              type="file"
              id="dedicated-photo-upload"
              accept="image/*"
              onChange={(e) => handleImageChange(e, false)}
              className="hidden"
            />

            {newBreadPhoto ? (
              <div className="w-full bg-stone-50 border-2 border-dashed border-stone-200 rounded-2xl p-6 flex flex-col items-center justify-center gap-3">
                <div className="relative">
                  <img src={newBreadPhoto} alt="Previsualización" className="w-24 h-24 rounded-full object-cover border-2 border-amber-100 shadow-md animate-fade-in" />
                  <span className="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-1 border border-white text-[10px]">✓</span>
                </div>
                <div className="grid grid-cols-2 gap-2 w-full">
                  <label
                    htmlFor="dedicated-photo-input"
                    className="bg-white border border-stone-200 hover:border-orange-500 hover:bg-orange-50 rounded-xl py-2 px-3 text-[11px] font-black text-stone-700 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    📸 Tomar foto
                  </label>
                  <label
                    htmlFor="dedicated-photo-upload"
                    className="bg-white border border-stone-200 hover:border-orange-500 hover:bg-orange-50 rounded-xl py-2 px-3 text-[11px] font-black text-stone-700 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    🖼️ Subir imagen
                  </label>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <label
                  htmlFor="dedicated-photo-input"
                  className="bg-stone-50 border-2 border-dashed border-stone-200 hover:border-orange-500 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors text-stone-500 font-semibold gap-2"
                >
                  <span className="text-3xl">📸</span>
                  <span className="text-[11px] font-black">Tomar foto</span>
                </label>
                <label
                  htmlFor="dedicated-photo-upload"
                  className="bg-stone-50 border-2 border-dashed border-stone-200 hover:border-orange-500 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors text-stone-500 font-semibold gap-2"
                >
                  <span className="text-3xl">🖼️</span>
                  <span className="text-[11px] font-black">Subir imagen</span>
                </label>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-500 mb-1.5">Nombre del Pan</label>
              <input
                type="text"
                placeholder="Ej: Pan de Huevo"
                value={newBreadName}
                onChange={(e) => setNewBreadName(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-500 mb-1.5">Precio Vendedor ($)</label>
              <input
                type="number"
                step="0.01"
                placeholder="Ej: 1600"
                value={newBreadPriceSeller}
                onChange={(e) => setNewBreadPriceSeller(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-500 mb-1.5">Precio Tienda o Persona ($)</label>
              <input
                type="number"
                step="0.01"
                placeholder="Ej: 2000"
                value={newBreadPriceStore}
                onChange={(e) => setNewBreadPriceStore(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={breadSubmitLoading}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3.5 rounded-2xl text-xs shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {breadSubmitLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : 'Guardar y Registrar Pan'}
          </button>
        </form>
      )}

      {/* =================== TAB: GESTIONAR CATÁLOGO (LISTA + EDICIÓN) =================== */}
      {activeTab === 'manage_breads' && (
        <div className="space-y-5">
          {editingBreadId && (
            /* Formulario flotante/edición */
            <form onSubmit={handleUpdateBread} className="bg-white rounded-[2rem] border border-orange-200 p-6 shadow-md space-y-4 animate-scale-up">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <h3 className="text-sm font-bold text-orange-850">Editar Producto Seleccionado</h3>
                <button
                  type="button"
                  onClick={() => setEditingBreadId(null)}
                  className="text-xs font-bold text-stone-400 hover:text-stone-600 cursor-pointer"
                >
                  Cancelar ✕
                </button>
              </div>

              {/* Reemplazar Foto - Cámara o Subir */}
              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1.5">Foto del Pan</label>

                {/* Input para cámara */}
                <input
                  type="file"
                  id="edit-photo-input"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => handleImageChange(e, true)}
                  className="hidden"
                />
                {/* Input para galería / archivos */}
                <input
                  type="file"
                  id="edit-photo-upload"
                  accept="image/*"
                  onChange={(e) => handleImageChange(e, true)}
                  className="hidden"
                />

                {editBreadPhoto ? (
                  <div className="w-full bg-stone-50/60 border-2 border-dashed border-stone-200 rounded-2xl p-4 flex flex-col items-center justify-center gap-2">
                    <img src={editBreadPhoto} alt="Edición vista previa" className="w-16 h-16 rounded-full object-cover border border-amber-100 shadow-2xs" />
                    <div className="grid grid-cols-2 gap-2 w-full mt-1">
                      <label
                        htmlFor="edit-photo-input"
                        className="bg-white border border-stone-200 hover:border-orange-500 hover:bg-orange-50 rounded-lg py-1.5 px-2 text-[10px] font-black text-stone-700 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      >
                        📸 Cámara
                      </label>
                      <label
                        htmlFor="edit-photo-upload"
                        className="bg-white border border-stone-200 hover:border-orange-500 hover:bg-orange-50 rounded-lg py-1.5 px-2 text-[10px] font-black text-stone-700 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      >
                        🖼️ Subir
                      </label>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <label
                      htmlFor="edit-photo-input"
                      className="bg-stone-50 border-2 border-dashed border-stone-200 hover:border-orange-500 rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors text-stone-500 font-semibold gap-1"
                    >
                      <span className="text-2xl">📸</span>
                      <span className="text-[10px] font-black">Cámara</span>
                    </label>
                    <label
                      htmlFor="edit-photo-upload"
                      className="bg-stone-50 border-2 border-dashed border-stone-200 hover:border-orange-500 rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors text-stone-500 font-semibold gap-1"
                    >
                      <span className="text-2xl">🖼️</span>
                      <span className="text-[10px] font-black">Subir</span>
                    </label>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1.5">Nombre del Pan</label>
                  <input
                    type="text"
                    value={editBreadName}
                    onChange={(e) => setEditBreadName(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1.5">Precio Vendedor ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editBreadPriceSeller}
                    onChange={(e) => setEditBreadPriceSeller(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1.5">Precio Tienda o Persona ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editBreadPriceStore}
                    onChange={(e) => setEditBreadPriceStore(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3.5 rounded-2xl text-xs shadow-md transition-all cursor-pointer"
              >
                Actualizar Datos del Pan
              </button>
            </form>
          )}

          {/* Listado Catálogo */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-stone-400 uppercase tracking-widest">Catálogo Actual de Panes</h3>
            {panes.length === 0 ? (
              <p className="text-xs text-stone-500 bg-white p-5 rounded-2xl border border-stone-100 text-center">Aún no hay panes en el catálogo.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {panes.map(pan => {
                  const meta = getBreadMetadata(pan)
                  const pSeller = parseFloat(pan.precio_unitario)
                  const pStore = parseFloat(meta.priceStore || pan.precio_unitario)

                  return (
                    <div key={pan.id} className="bg-white rounded-3xl border border-stone-100 p-4 shadow-xs flex items-center gap-4">
                      {/* Miniatura imagen */}
                      <div className="w-20 h-20 shrink-0 rounded-2xl overflow-hidden bg-stone-50 border border-stone-100">
                        {meta.photo ? (
                          <img src={meta.photo} alt={pan.nombre} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-amber-600 text-2xl">🥖</div>
                        )}
                      </div>

                      {/* Detalles y acciones */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between h-full">
                        <div className="min-w-0">
                          <h4 className="font-bold text-stone-900 text-base truncate">{pan.nombre}</h4>
                          <p className="text-[10px] text-stone-400 font-bold uppercase mt-1 truncate">
                            Vend $ {pSeller} · Tienda $ {pStore}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 mt-3">
                          <button
                            onClick={() => {
                              setEditingBreadId(pan.id)
                              setEditBreadName(pan.nombre)
                              setEditBreadPriceSeller(pSeller.toString())
                              setEditBreadPriceStore(pStore.toString())
                              setEditBreadPhoto(meta.photo)
                            }}
                            className="flex-1 bg-stone-50 hover:bg-orange-50 text-stone-600 hover:text-orange-700 border border-stone-200/80 hover:border-orange-200 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => handleDeleteBread(pan.id)}
                            className="flex-1 bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 border border-rose-100 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
