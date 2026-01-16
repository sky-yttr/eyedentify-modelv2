import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { EyeIcon, UserIcon, ArrowPathIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { citizensService, type CitizenRow } from '../services/citizensService';
import { auditService } from '../services/auditService';
import { playSuccessBeepSimple } from '../utils/audioUtils';
import { socketService } from '../lib/socket';
import Button from '../components/Button';

export default function Identification() {
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState({ val: 0, msg: 'Prêt' });
  const [foundCitizen, setFoundCitizen] = useState<any>(null);
  const [confidence, setConfidence] = useState(0);
  const [totalCitizens, setTotalCitizens] = useState(0);
  const navigate = useNavigate();

  // Initialize socket and statistics
  useEffect(() => {
    socketService.connect();

    const fetchTotal = async () => {
      try {
        const count = await citizensService.getTotalCitizensCount();
        setTotalCitizens(count);
      } catch (error) {
        console.error('Erreur lors du chargement du total:', error);
      }
    };
    fetchTotal();

    // Listen for socket events
    socketService.onScanStatus((data) => {
      setScanStatus(data);
    });

    socketService.onIdentifyResult((data) => {
      if (data.success && data.matched) {
        setIsScanning(false);
        setFoundCitizen(data.citizen);
        setConfidence(data.confidence);
        playSuccessBeepSimple();

        // Log audit
        auditService.logOperation({
          type: 'Identification',
          agent: 'Opérateur système',
          result: 'succès',
          citizenCni: data.citizen.cedeaonumber,
          duration: 3,
          details: { confidence: data.confidence, eye: data.eye_used }
        });
      }
    });

    return () => {
      socketService.stopScan();
      socketService.offAll();
    };
  }, []);

  const startScan = () => {
    setFoundCitizen(null);
    setConfidence(0);
    setIsScanning(true);
    setScanStatus({ val: 0, msg: 'Initialisation du scanner...' });
    socketService.startAutoScan('IDENTIFY-' + Date.now(), 'any', 'identify');
  };

  const stopScan = () => {
    setIsScanning(false);
    socketService.stopScan();
  };

  const handleRetry = () => {
    setFoundCitizen(null);
    setIsScanning(false);
  };

  return (
    <div className="max-w-6xl mx-auto px-4">
      {/* En-tête */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Identification Biométrique</h1>
        <p className="text-gray-600 mt-2">Recherche instantanée dans le registre national</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Scanner iris */}
        <div className="lg:col-span-2 space-y-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card overflow-hidden"
          >
            <div className="aspect-video bg-black rounded-xl overflow-hidden relative border-4 border-gray-800 shadow-2xl">
              {isScanning ? (
                <>
                  <img
                    src="/video_feed?stream=ir"
                    alt="Camera feed"
                    className="w-full h-full object-cover opacity-80"
                  />
                  {/* Digital Overlay */}
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute inset-0 border-[20px] border-black/20" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-2 border-primary-500/50 rounded-full animate-pulse" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border border-primary-400/30 rounded-full" />

                    {/* Scanning Line */}
                    <motion.div
                      className="absolute left-0 right-0 h-1 bg-primary-500 shadow-[0_0_15px_rgba(var(--primary-rgb),0.8)]"
                      animate={{ top: ['10%', '90%', '10%'] }}
                      transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                    />
                  </div>

                  {/* Status Overlay */}
                  <div className="absolute bottom-6 left-6 right-6">
                    <div className="bg-black/60 backdrop-blur-md rounded-lg p-4 border border-white/10">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-white text-sm font-medium">{scanStatus.msg}</span>
                        <span className="text-primary-400 font-mono text-sm">{scanStatus.val}%</span>
                      </div>
                      <div className="w-full bg-gray-700/50 rounded-full h-1.5 overflow-hidden">
                        <motion.div
                          className="h-full bg-primary-500 shadow-[0_0_10px_#22c55e]"
                          animate={{ width: `${scanStatus.val}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </>
              ) : foundCitizen ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900 group">
                  <div className="relative">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="w-32 h-32 bg-green-500 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-green-500/20"
                    >
                      <CheckCircleIcon className="w-20 h-20 text-white" />
                    </motion.div>
                  </div>
                  <h3 className="text-white text-2xl font-bold mb-1">IDENTIFICATION RÉUSSIE</h3>
                  <p className="text-green-400 font-mono uppercase tracking-widest text-sm">Correspondance unique trouvée</p>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900 border-2 border-dashed border-gray-700">
                  <EyeIcon className="w-24 h-24 text-gray-700 mb-4" />
                  <p className="text-gray-500 font-medium">Scanner en attente</p>
                  <Button
                    onClick={startScan}
                    variant="primary"
                    className="mt-6 px-10"
                    size="lg"
                  >
                    Démarrer la capture
                  </Button>
                </div>
              )}
            </div>

            {/* Results Section */}
            <AnimatePresence>
              {foundCitizen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="border-t border-gray-100 bg-gray-50/50 p-6"
                >
                  <div className="flex items-center space-x-6">
                    <div className="w-24 h-24 bg-gray-200 rounded-xl overflow-hidden shadow-inner border-2 border-white">
                      {foundCitizen.photo_path ? (
                        <img
                          src={`/api/photos/${foundCitizen.photo_path.split(/[\\/]/).pop()}`}
                          alt="Citizen"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          <UserIcon className="w-10 h-10" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="text-xl font-bold text-gray-900">
                            {foundCitizen.prenoms} {foundCitizen.nom}
                          </h4>
                          <p className="text-primary-600 font-mono text-sm">{foundCitizen.cedeaonumber}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-gray-500 uppercase font-bold tracking-tight">Indice de confiance</span>
                          <div className="text-2xl font-black text-green-600">{confidence}%</div>
                        </div>
                      </div>
                      <div className="mt-4 flex space-x-3">
                        <Button
                          onClick={() => navigate(`/citoyens/${foundCitizen.cedeaonumber}`)}
                          variant="primary"
                          size="sm"
                        >
                          Accéder au dossier complet
                        </Button>
                        <Button
                          onClick={handleRetry}
                          variant="secondary"
                          size="sm"
                        >
                          Réinitialiser
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Panneau latéral */}
        <div className="space-y-6">
          {/* Instructions */}
          <div className="glass-card bg-primary-50/30 border-primary-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <ArrowPathIcon className="w-5 h-5 mr-2 text-primary-600" />
              Guide de Scan
            </h3>
            <ul className="space-y-4">
              {[
                "Maintenir une distance de 15-20cm",
                "Retirer lunettes ou lentilles teintées",
                "Regarder fixement le cercle central",
                "Le scan s'arrête automatiquement"
              ].map((text, i) => (
                <li key={i} className="flex items-center text-sm text-gray-700">
                  <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-xs font-bold text-primary-600 mr-3 shadow-sm border border-primary-100">
                    {i + 1}
                  </div>
                  {text}
                </li>
              ))}
            </ul>
          </div>

          {/* État du Matériel */}
          <div className="glass-card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Diagnostic Matériel</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 rounded-lg bg-green-50/50">
                <span className="text-sm font-medium text-gray-700">Caméra IR (RealSense)</span>
                <div className="flex items-center text-green-600 text-xs font-bold bg-white px-2 py-1 rounded-full shadow-sm border border-green-100">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5 animate-pulse" />
                  ACTIF
                </div>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-green-50/50">
                <span className="text-sm font-medium text-gray-700">Moteur Biométrique</span>
                <div className="flex items-center text-green-600 text-xs font-bold bg-white px-2 py-1 rounded-full shadow-sm border border-green-100">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5 animate-pulse" />
                  PRÊT
                </div>
              </div>
              <div className="bg-gray-100 p-4 rounded-xl">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs text-gray-500 uppercase font-bold">Total Citizens</span>
                  <span className="text-lg font-bold text-gray-800">{totalCitizens}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action rapide */}
          {isScanning && (
            <Button
              onClick={stopScan}
              variant="secondary"
              className="w-full border-red-200 text-red-600 hover:bg-red-50"
            >
              <XCircleIcon className="w-5 h-5 mr-2" />
              Abandonner le scan
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}