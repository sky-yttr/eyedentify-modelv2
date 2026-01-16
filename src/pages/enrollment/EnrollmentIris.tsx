import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { EyeIcon, CheckCircleIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import Button from '../../components/Button';
import { socketService } from '../../lib/socket';
import { citizensService } from '../../services/citizensService';

const IRIS_PREVIEW_URL = '/video_feed?stream=ir';

export default function EnrollmentIris() {
  const [currentEye, setCurrentEye] = useState<'left' | 'right'>('left');
  const [scanStatus, setScanStatus] = useState({ val: 0, msg: 'Prêt pour le scan' });
  const [scannedEyes, setScannedEyes] = useState<{ left: boolean; right: boolean }>({ left: false, right: false });
  const [isFinishing, setIsFinishing] = useState(false);

  const navigate = useNavigate();
  const sessionId = sessionStorage.getItem('enrollmentSessionId');

  const startScan = useCallback((eye: 'left' | 'right') => {
    if (!sessionId) return;
    setScanStatus({ val: 0, msg: `Positionnement œil ${eye === 'left' ? 'GAUCHE' : 'DROIT'}...` });
    socketService.startAutoScan(sessionId, eye, 'enroll');
  }, [sessionId]);

  useEffect(() => {
    socketService.connect();

    socketService.onScanStatus((data) => {
      setScanStatus(data);
    });

    socketService.onIrisResult((data) => {
      if (data.success) {
        if (currentEye === 'left') {
          setScannedEyes((prev: { left: boolean; right: boolean }) => ({ ...prev, left: true }));
          setCurrentEye('right');
          setScanStatus({ val: 0, msg: 'Œil GAUCHE capturé ! Passez à l\'œil DROIT.' });
          // Wait 2 seconds then start right eye
          setTimeout(() => startScan('right'), 2000);
        } else {
          setScannedEyes((prev: { left: boolean; right: boolean }) => ({ ...prev, right: true }));
          setScanStatus({ val: 100, msg: 'Tous les iris ont été capturés !' });
          finishEnrollment();
        }
      } else {
        setScanStatus({ val: 0, msg: `Erreur: ${data.message}. Réessai...` });
      }
    });

    // Start initial scan
    const timer = setTimeout(() => startScan('left'), 1500);

    return () => {
      socketService.stopScan();
      socketService.offAll();
      clearTimeout(timer);
    };
  }, [currentEye, startScan]);

  const finishEnrollment = async () => {
    if (isFinishing) return;
    setIsFinishing(true);

    try {
      const dataStr = sessionStorage.getItem('enrollmentData');
      if (!dataStr || !sessionId) throw new Error('Données manquantes');

      const formData = JSON.parse(dataStr);
      await citizensService.completeEnrollment(sessionId, formData);

      setTimeout(() => navigate('/enroler/succes'), 1500);
    } catch (error: any) {
      alert(`Erreur finale: ${error.message}`);
      setIsFinishing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4">
      {/* ================= HEADER ================= */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center">
          <EyeIcon className="w-8 h-8 mr-3 text-primary-600" />
          Scan Biométrique IR
        </h1>
        <p className="text-gray-600 mt-2">
          Étape 2 sur 2 — Capture des iris (Auto-détection)
        </p>

        {/* Progress bar */}
        <div className="mt-6">
          <div className="flex justify-between mb-2">
            <span className="text-sm font-medium text-primary-600">
              Progression: {scannedEyes.left && scannedEyes.right ? 'Terminal' : scannedEyes.left ? '75%' : '50%'}
            </span>
            <span className="text-sm text-gray-500">{scannedEyes.left && scannedEyes.right ? '100%' : scannedEyes.left ? '75%' : '50%'}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-primary-500 h-2 rounded-full transition-all duration-500"
              style={{ width: scannedEyes.left && scannedEyes.right ? '100%' : scannedEyes.left ? '75%' : '50%' }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* ================= SCANNER ================= */}
        <div className="lg:col-span-3 space-y-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card p-2 bg-black overflow-hidden shadow-2xl border-4 border-gray-800"
          >
            <div className="aspect-square bg-black rounded-lg overflow-hidden relative">
              {/* 🎥 LIVE IR FEED */}
              <img
                src={IRIS_PREVIEW_URL}
                alt="Iris IR Feed"
                className="absolute inset-0 w-full h-full object-cover opacity-80"
              />

              {/* AUTOMATIC SCAN OVERLAY */}
              <AnimatePresence>
                {scanStatus.val > 0 && scanStatus.val < 100 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 border-[4px] border-primary-400/50 pointer-events-none"
                  >
                    <div className="absolute top-0 left-0 w-20 h-20 border-t-4 border-l-4 border-primary-500 mt-4 ml-4" />
                    <div className="absolute top-0 right-0 w-20 h-20 border-t-4 border-r-4 border-primary-500 mt-4 mr-4" />
                    <div className="absolute bottom-0 left-0 w-20 h-20 border-b-4 border-l-4 border-primary-500 mb-4 ml-4" />
                    <div className="absolute bottom-0 right-0 w-20 h-20 border-b-4 border-r-4 border-primary-500 mb-4 mr-4" />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* SCANNING PROGRESS */}
              <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    <div className={`w-3 h-3 rounded-full mr-2 ${scanStatus.val > 0 ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`} />
                    <span className="text-white text-sm font-bold tracking-widest uppercase">
                      {currentEye === 'left' ? 'Œil Gauche' : 'Œil Droit'}
                    </span>
                  </div>
                  <span className="text-primary-400 font-mono text-xl">{scanStatus.val}%</span>
                </div>
                <div className="w-full bg-gray-700 h-1.5 rounded-full overflow-hidden">
                  <motion.div
                    animate={{ width: `${scanStatus.val}%` }}
                    className="h-full bg-primary-500"
                  />
                </div>
              </div>

              {/* SUCCESS OVERLAY */}
              {scannedEyes.left && scannedEyes.right && (
                <div className="absolute inset-0 bg-green-600/90 flex flex-col items-center justify-center text-white z-50">
                  <CheckCircleIcon className="w-24 h-24 mb-4" />
                  <h2 className="text-3xl font-bold">Enrôlement Terminé</h2>
                  <p className="mt-2 text-green-100">Finalisation de votre dossier...</p>
                </div>
              )}
            </div>
          </motion.div>

          <div className="flex items-center justify-center p-4 bg-gray-50 rounded-xl border border-gray-100">
            <InformationCircleIcon className="w-6 h-6 text-primary-500 mr-3" />
            <p className="text-sm font-medium text-gray-700">
              {scanStatus.msg}
            </p>
          </div>
        </div>

        {/* ================= SIDEBAR: STATUS & INFO ================= */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card">
            <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center">
              <div className="w-1 h-6 bg-primary-500 rounded-full mr-3" />
              État du Scan
            </h3>

            <div className="space-y-4">
              <div className={`flex items-center p-4 rounded-xl border ${scannedEyes.left ? 'bg-green-50 border-green-100' : 'bg-gray-50 border-gray-100'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-4 ${scannedEyes.left ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-400'}`}>
                  {scannedEyes.left ? <CheckCircleIcon className="w-6 h-6" /> : "L"}
                </div>
                <div>
                  <p className={`font-bold ${scannedEyes.left ? 'text-green-800' : 'text-gray-500'}`}>Œil Gauche</p>
                  <p className="text-xs text-gray-400">{scannedEyes.left ? 'Capturé avec succès' : 'En attente...'}</p>
                </div>
              </div>

              <div className={`flex items-center p-4 rounded-xl border ${scannedEyes.right ? 'bg-green-50 border-green-100' : 'bg-gray-50 border-gray-100'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-4 ${scannedEyes.right ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-400'}`}>
                  {scannedEyes.right ? <CheckCircleIcon className="w-6 h-6" /> : "R"}
                </div>
                <div>
                  <p className={`font-bold ${scannedEyes.right ? 'text-green-800' : 'text-gray-500'}`}>Œil Droit</p>
                  <p className="text-xs text-gray-400">{scannedEyes.right ? 'Capturé avec succès' : 'En attente...'}</p>
                </div>
              </div>
            </div>

            <div className="mt-8 p-4 bg-orange-50 rounded-xl border border-orange-100 italic text-xs text-orange-800">
              "Le scan démarrera automatiquement dès que vos yeux seront détectés et stables. Veuillez cligner des yeux naturellement."
            </div>
          </div>

          <div className="glass-card bg-primary-600 text-white">
            <h4 className="font-bold mb-3 flex items-center">
              <InformationCircleIcon className="w-5 h-5 mr-2" />
              Guide de Scan
            </h4>
            <ul className="text-xs space-y-2 text-primary-100">
              <li>• Gardez la tête droite</li>
              <li>• Regardez la lentille IR</li>
              <li>• Ouvrez bien les yeux</li>
              <li>• Ne portez pas de masque</li>
            </ul>
          </div>
        </div>
      </div>

      {/* BOUTON DE SECOURS SI AUTO-SCAN ECHOUE */}
      <div className="mt-8 flex justify-center">
        <Button
          variant="secondary"
          onClick={() => startScan(currentEye)}
          disabled={scannedEyes.left && scannedEyes.right}
          size="sm"
          className="text-xs text-gray-400 hover:text-gray-600"
        >
          Relancer la détection auto ({currentEye})
        </Button>
      </div>
    </div>
  );
}
