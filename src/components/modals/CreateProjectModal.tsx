import React, { useState } from 'react';
import { Crosshair, X } from 'lucide-react';

interface CreateProjectModalProps {
  currentMapCenter: { lat: number; lng: number };
  onClose: () => void;
  onCreate: (input: {
    name: string;
    description: string;
    centerLat: number;
    centerLng: number;
  }) => Promise<void>;
}

export const CreateProjectModal: React.FC<CreateProjectModalProps> = ({
  currentMapCenter,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [latText, setLatText] = useState(currentMapCenter.lat.toFixed(6));
  const [lngText, setLngText] = useState(currentMapCenter.lng.toFixed(6));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleUseCurrentCenter = () => {
    setLatText(currentMapCenter.lat.toFixed(6));
    setLngText(currentMapCenter.lng.toFixed(6));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const lat = Number(latText);
    const lng = Number(lngText);

    if (!trimmedName) {
      setError('Informe o nome da obra, condomínio ou unidade.');
      return;
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setError('Latitude inválida (deve estar entre -90 e 90).');
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setError('Longitude inválida (deve estar entre -180 e 180).');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onCreate({
        name: trimmedName,
        description: description.trim(),
        centerLat: lat,
        centerLng: lng,
      });
      onClose();
    } catch {
      setError('Não foi possível salvar o projeto.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-project-title"
    >
      <div className="w-full max-w-md rounded-lg border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <h2 id="new-project-title" className="text-sm font-semibold text-slate-100">
            Novo Projeto / Obra
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label
              htmlFor="proj-name"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Nome do Projeto
            </label>
            <input
              id="proj-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Condomínio Jardins Viena"
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="proj-desc"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Descrição Técnica
            </label>
            <textarea
              id="proj-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Documentação de backbone subterrâneo e atendimento CFTV/FTTx."
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none resize-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-300">
                Coordenadas Centrais
              </span>
              <button
                type="button"
                onClick={handleUseCurrentCenter}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300"
              >
                <Crosshair className="w-3 h-3" />
                <span>Usar centro atual do mapa</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="proj-lat"
                  className="block text-[11px] text-slate-400 mb-1"
                >
                  Latitude
                </label>
                <input
                  id="proj-lat"
                  type="text"
                  value={latText}
                  onChange={(e) => setLatText(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 font-mono-tabular focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="proj-lng"
                  className="block text-[11px] text-slate-400 mb-1"
                >
                  Longitude
                </label>
                <input
                  id="proj-lng"
                  type="text"
                  value={lngText}
                  onChange={(e) => setLngText(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 font-mono-tabular focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-sky-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Criando...' : 'Criar Projeto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
