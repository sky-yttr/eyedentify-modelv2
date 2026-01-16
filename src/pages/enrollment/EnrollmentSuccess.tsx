import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircleIcon, DocumentTextIcon, PrinterIcon, HomeIcon, EyeIcon } from '@heroicons/react/24/outline';
import { useAuthStore } from '../../store/authStore';
import Button from '../../components/Button';

export default function EnrollmentSuccess() {
  const [enrollmentDetails, setEnrollmentDetails] = useState<any>(null);
  const navigate = useNavigate();
  const { user } = useAuthStore();

  useEffect(() => {
    const rawData = sessionStorage.getItem('enrollmentData');
    const photoUrl = sessionStorage.getItem('enrollmentPhotoUrl');

    if (!rawData) {
      // If no data, maybe we just finished and it was cleaned up, 
      // but usually we keep it for this success page.
      // EnrollmentIris should NOT clean up before we get here if we want to show details.
      return;
    }

    try {
      const data = JSON.parse(rawData);
      setEnrollmentDetails({
        ...data,
        photoUrl
      });
    } catch (e) {
      console.error('Failed to parse enrollment data');
    }
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleNewEnrollment = () => {
    sessionStorage.removeItem('enrollmentData');
    sessionStorage.removeItem('enrollmentSessionId');
    sessionStorage.removeItem('enrollmentPhotoUrl');
    navigate('/enroler');
  };

  if (!enrollmentDetails) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <CheckCircleIcon className="w-20 h-20 text-success-500 mx-auto mb-6" />
        <h1 className="text-3xl font-bold text-gray-900">Enrôlement Terminé</h1>
        <p className="text-gray-600 mt-4">Le citoyen a été enregistré avec succès dans la base de données.</p>
        <div className="mt-10 flex justify-center gap-4">
          <Button onClick={() => navigate('/tableau-de-bord')} variant="secondary">Dashboard</Button>
          <Button onClick={handleNewEnrollment} variant="primary">Nouvel Enrôlement</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4">
      {/* Header */}
      <div className="mb-10 text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
          className="w-24 h-24 bg-success-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-success-200"
        >
          <CheckCircleIcon className="w-14 h-14 text-white" />
        </motion.div>

        <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Succès de l'Enrôlement</h1>
        <p className="text-gray-500 mt-3 text-lg">Le dossier biométrique a été créé et sécurisé.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
        {/* Photo Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:col-span-1"
        >
          <div className="glass-card overflow-hidden p-0 h-full">
            <div className="aspect-[3/4] bg-gray-100 relative">
              {enrollmentDetails.photoUrl ? (
                <img
                  src={enrollmentDetails.photoUrl}
                  alt="Citoyen"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  Pas de photo
                </div>
              )}
              <div className="absolute top-4 right-4 h-8 w-8 bg-success-500 rounded-full flex items-center justify-center shadow-lg">
                <CheckCircleIcon className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="p-4 bg-gray-50 border-t border-gray-100">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest text-center">Identité Biométrique</p>
            </div>
          </div>
        </motion.div>

        {/* Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="md:col-span-2"
        >
          <div className="glass-card h-full flex flex-col">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
              <h3 className="text-xl font-bold text-gray-900">Informations Enregistrées</h3>
              <span className="px-3 py-1 bg-success-50 text-success-700 text-xs font-bold rounded-full border border-success-100 uppercase tracking-wider">
                Actif
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-8 gap-y-6 flex-grow">
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Prénoms</p>
                <p className="text-lg font-semibold text-gray-800">{enrollmentDetails.firstName}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Nom</p>
                <p className="text-lg font-semibold text-gray-800 uppercase">{enrollmentDetails.lastName}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Date de Naissance</p>
                <p className="text-gray-800">{enrollmentDetails.birthDate}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Lieu de Naissance</p>
                <p className="text-gray-800">{enrollmentDetails.birthPlace}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Adresse</p>
                <p className="text-gray-800">{enrollmentDetails.address || 'Non spécifiée'}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Téléphone</p>
                <p className="text-gray-800 font-mono">{enrollmentDetails.phone || 'Non spécifié'}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Genre</p>
                <p className="text-gray-800">{enrollmentDetails.gender === 'M' ? 'Masculin' : enrollmentDetails.gender === 'F' ? 'Féminin' : 'Autre'}</p>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-gray-100 flex items-center justify-between text-sm text-gray-400 italic">
              <div className="flex items-center">
                <EyeIcon className="w-4 h-4 mr-2" />
                Iris gauche et droit capturés
              </div>
              <div>
                Agent: {user?.fullName || 'Opérateur system'}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="flex flex-wrap items-center justify-center gap-4 py-6"
      >
        <Button
          onClick={handlePrint}
          variant="secondary"
          size="lg"
          className="min-w-[200px]"
        >
          <PrinterIcon className="w-5 h-5 mr-3" />
          Imprimer le Dossier
        </Button>

        <Button
          onClick={handleNewEnrollment}
          variant="primary"
          size="lg"
          className="min-w-[200px]"
        >
          <DocumentTextIcon className="w-5 h-5 mr-3" />
          Nouvel Enrôlement
        </Button>

        <Link
          to="/tableau-de-bord"
          className="flex items-center px-6 py-3 text-gray-600 hover:text-primary-600 font-medium transition-colors"
        >
          <HomeIcon className="w-5 h-5 mr-2" />
          Tableau de bord
        </Link>
      </motion.div>
    </div>
  );
}