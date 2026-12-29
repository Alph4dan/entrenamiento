import { useCallback, useEffect, useRef, useState } from 'react';
import { queueChanges, syncAction, uploadOptions, uploadPayload } from './sync.js';

const STORAGE_KEY = 'rutina_pro_ab_v1';
const SYNC_ID_KEY = 'rutina_pro_sync_id_v1';
const DEFAULT_SYNC_ID = 'rutina-vicmac';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDr5iR8arqRk8_lfQjjVr0GVAHKSCOv9bo',
  authDomain: 'entrenamiento-6b4d6.firebaseapp.com',
  projectId: 'entrenamiento-6b4d6',
  storageBucket: 'entrenamiento-6b4d6.firebasestorage.app',
  messagingSenderId: '441345472765',
  appId: '1:441345472765:web:2f7f0cb711b07fdcf82694',
  measurementId: 'G-7YW5GRBRE8'
};

function readLocalData() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    // Con el almacenamiento restringido la app sigue funcionando en memoria.
  }
  return {
    logs: saved?.logs || {},
    dayPlans: saved?.dayPlans || {},
    notes: saved?.notes || {},
    completedDays: saved?.completedDays || {},
    settings: { defaultRestSec: 90, soundEnabled: true, ...saved?.settings },
    updatedAt: Number(saved?.updatedAt) || 0,
    restoreFields: Array.isArray(saved?.restoreFields) ? saved.restoreFields : []
  };
}

function readSyncId() {
  try {
    return localStorage.getItem(SYNC_ID_KEY) || DEFAULT_SYNC_ID;
  } catch {
    return DEFAULT_SYNC_ID;
  }
}

// Los scripts defer de Firebase se ejecutan después de app.js y antes de este evento.
const firebaseReady = new Promise((resolve) => {
  document.addEventListener('DOMContentLoaded', () => {
    try {
      const { firebase } = window;
      if (!firebase?.firestore) return resolve(null);
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      const db = firebase.firestore();
      db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
      resolve(db);
    } catch {
      resolve(null);
    }
  }, { once: true });
});

export function useWorkoutData() {
  const [data, setData] = useState(readLocalData);
  const [syncId, setSyncId] = useState(readSyncId);
  const [syncStatus, setSyncStatus] = useState('connecting');
  const [syncError, setSyncError] = useState('');
  const latest = useRef(data);
  const upload = useRef(null);
  const edited = useRef(false);
  const debounce = useRef(null);
  const pending = useRef({});

  const persist = useCallback((next) => {
    latest.current = next;
    setData(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // La sincronización puede continuar aunque no haya espacio local.
    }
  }, []);

  // Solo las ediciones del usuario cambian la fecha del registro.
  const saveChanges = useCallback((patch, { replace = false, full = false } = {}) => {
    const current = latest.current;
    const changes = typeof patch === 'function' ? patch(current) : patch;
    edited.current = true;
    pending.current = queueChanges(pending.current, current, changes);
    const next = { ...current, ...changes, updatedAt: Date.now() };
    if (replace) next.restoreFields = [...new Set([...(current.restoreFields || []), ...Object.keys(changes)])];
    persist(next);
    clearTimeout(debounce.current);
    if (!upload.current) return;
    if (full || replace) upload.current(full);
    else debounce.current = setTimeout(upload.current, 550);
  }, [persist]);

  useEffect(() => {
    let closed = false;
    let unsubscribe;
    setSyncStatus('connecting');
    setSyncError('');

    function onError(error) {
      if (closed) return;
      setSyncStatus('error');
      setSyncError(error?.code === 'permission-denied'
        ? 'Permiso denegado en reglas de Firestore'
        : error?.message || 'Error de conexión');
    }

    firebaseReady.then((db) => {
      if (closed) return;
      if (!db) {
        setSyncStatus('offline');
        return;
      }

      const doc = db.collection('routines').doc(syncId);
      async function push(full = false) {
        clearTimeout(debounce.current);
        const current = latest.current;
        const payload = uploadPayload(current, pending.current, full);
        const options = uploadOptions(payload, current.restoreFields);
        setSyncStatus('syncing');
        try {
          await doc.set(payload, options);
          if (!closed && latest.current === current) {
            pending.current = {};
            if (current.restoreFields?.length) persist({ ...current, restoreFields: [] });
            setSyncStatus('synced');
            setSyncError('');
          }
        } catch (error) {
          onError(error);
        }
      }

      unsubscribe = doc.onSnapshot({ includeMetadataChanges: true }, (snap) => {
        if (closed || snap.metadata.hasPendingWrites) return;
        const remote = snap.exists ? snap.data() : null;
        const local = latest.current;

        const { fromCache } = snap.metadata;
        if (!fromCache) upload.current = push;
        const action = syncAction(local, remote, fromCache, edited.current);

        if (action === 'download') {
          edited.current = false;
          pending.current = {};
          clearTimeout(debounce.current);
          persist({
            logs: remote.logs || local.logs,
            dayPlans: remote.dayPlans || local.dayPlans,
            notes: remote.notes || local.notes,
            completedDays: remote.completedDays || local.completedDays,
            settings: { ...local.settings, ...remote.settings },
            updatedAt: Number(remote.updatedAt)
          });
        } else if (action === 'upload') {
          if (!local.updatedAt) persist({ ...local, updatedAt: Date.now() });
          push(true);
          return;
        }
        setSyncStatus(snap.metadata.fromCache ? 'offline' : 'synced');
        setSyncError('');
      }, onError);
    }).catch(onError);

    return () => {
      closed = true;
      clearTimeout(debounce.current);
      upload.current = null;
      unsubscribe?.();
    };
  }, [syncId, persist]);

  function changeSyncId(id) {
    if (id === syncId) return;
    try {
      localStorage.setItem(SYNC_ID_KEY, id);
    } catch {
      // El código sigue siendo válido durante la sesión.
    }
    edited.current = false;
    pending.current = {};
    persist({ ...latest.current, updatedAt: 0, restoreFields: [] });
    setSyncId(id);
  }

  return { data, saveChanges, syncId, changeSyncId, syncStatus, syncError };
}
