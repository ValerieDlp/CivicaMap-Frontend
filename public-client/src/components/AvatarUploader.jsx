import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { deleteAvatar, uploadAvatar } from '../services/clientApiService.js';

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

export default function AvatarUploader() {
  const { user, updateUser } = useAuth();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => { setImageFailed(false); }, [user.avatarThumb]);

  function pick(event) {
    const selected = event.target.files?.[0];
    setError('');
    setMessage('');
    if (!selected) return;
    if (!ALLOWED.includes(selected.type)) {
      setError('Formato no permitido. Usa JPG, PNG o WEBP.');
      return;
    }
    if (selected.size > MAX_BYTES) {
      setError('La imagen supera los 2 MB permitidos.');
      return;
    }
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  function clearSelection() {
    setFile(null);
    setPreview('');
    if (inputRef.current) inputRef.current.value = '';
  }

  async function upload() {
    if (!file || busy) return;
    setBusy(true);
    setError('');
    try {
      const updated = await uploadAvatar(file);
      updateUser(updated);
      clearSelection();
      setMessage('Avatar actualizado. Se almacenó en Cloudinary y se muestra optimizado.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      updateUser(await deleteAvatar());
      setMessage('Avatar eliminado.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  const shown = preview || (!imageFailed && user.avatarThumb) || '';

  return (
    <section className="avatar-card" aria-label="Foto de perfil">
      {shown
        ? <img className="avatar-img" src={shown} alt={`Avatar de ${user.nombre}`} onError={() => setImageFailed(true)} />
        : <span className="avatar-img avatar-placeholder" aria-hidden="true">{(user.nombre || '?').charAt(0).toUpperCase()}</span>}
      <div className="avatar-actions">
        <strong>Foto de perfil</strong>
        <small className="muted">JPG, PNG o WEBP · máx. 2 MB · se aloja en Cloudinary</small>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} disabled={busy} />
        <div className="avatar-buttons">
          <button className="button button-primary" type="button" onClick={upload} disabled={!file || busy}>
            {busy ? 'Subiendo...' : 'Subir avatar'}
          </button>
          {user.avatar && !file && (
            <button className="button button-secondary" type="button" onClick={remove} disabled={busy}>Quitar</button>
          )}
        </div>
        {error && <p className="inline-error" role="alert">{error}</p>}
        {message && <p className="success-message" role="status">{message}</p>}
      </div>
    </section>
  );
}
