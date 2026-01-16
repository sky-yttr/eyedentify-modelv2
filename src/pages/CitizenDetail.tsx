import { useParams, Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon,
  PrinterIcon,
  CalendarIcon,
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  HomeIcon,
  EyeIcon,
  UserIcon,
  IdentificationIcon,
  FingerPrintIcon,
  QrCodeIcon,
  ShieldCheckIcon,
  TrashIcon
} from '@heroicons/react/24/outline';
import Button from '../components/Button';
import { citizensService, type CitizenRow } from '../services/citizensService';

export default function CitizenDetail() {
  const { cni } = useParams<{ cni: string }>();
  const navigate = useNavigate();
  const [citizen, setCitizen] = useState<CitizenRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCitizen = async () => {
      if (!cni) {
        setError('Numéro CNI manquant');
        setLoading(false);
        return;
      }

      try {
        const data = await citizensService.getCitizenByCni(cni);
        setCitizen(data);
      } catch (error) {
        console.error('Erreur lors du chargement du citoyen:', error);
        setError('Citoyen non trouvé ou erreur de chargement');
      } finally {
        setLoading(false);
      }
    };

    fetchCitizen();
  }, [cni]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDelete = async () => {
    if (!citizen) return;

    const confirmDelete = window.confirm(`Êtes-vous sûr de vouloir supprimer le citoyen ${citizen.prenoms} ${citizen.nom} ? Cette action est irréversible.`);
    if (!confirmDelete) return;

    setIsDeleting(true);
    try {
      await citizensService.deleteCitizen(citizen.id);
      navigate('/citoyens');
    } catch (error: any) {
      console.error('Erreur lors de la suppression:', error);
      alert(error.message || 'Une erreur est survenue lors de la suppression.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin-slow w-12 h-12 border-4 border-senegal-green border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (error || !citizen) {
    return (
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200 }}
            className="w-20 h-20 bg-red-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl"
          >
            <UserIcon className="w-10 h-10 text-white" />
          </motion.div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Citoyen non trouvé</h1>
          <p className="text-gray-600 mb-8">{error || 'Le citoyen demandé n\'existe pas dans la base de données.'}</p>
          <div className="flex justify-center space-x-4">
            <Button
              onClick={() => navigate('/citoyens')}
              variant="secondary"
            >
              Retour à la liste
            </Button>
            <Button
              onClick={() => navigate('/tableau-de-bord')}
              variant="primary"
            >
              Tableau de bord
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 print:p-0">
      {/* Printable Area (Hidden on screen) */}
      <div className="hidden print:block certificate-print-area print-exact">
        <div className="w-[21cm] h-[29.7cm] p-12 bg-white border-[10px] border-green-800 relative mx-auto my-0">
          <div className="flex justify-between items-start mb-12">
            <div className="text-center">
              <p className="font-bold text-xs uppercase">République du Sénégal</p>
              <p className="text-[8px] uppercase">Un Peuple - Un But - Une Foi</p>
              <div className="w-12 h-12 bg-green-100 rounded-full mx-auto my-2 flex items-center justify-center">
                <ShieldCheckIcon className="w-8 h-8 text-green-700" />
              </div>
              <p className="font-bold text-[10px]">MINISTÈRE DE L'INTÉRIEUR</p>
              <p className="text-[8px]">Direction de l'Automatisation des Fichiers</p>
            </div>
            <div className="text-center pt-4">
              <h2 className="text-xl font-black uppercase tracking-[0.2em] text-green-900">CERTIFICAT D'IDENTITÉ</h2>
              <p className="text-[10px] mt-2 font-mono">Document officiel sécurisé par Biométrie Iris</p>
            </div>
            <div className="w-24 h-24 border-2 border-gray-100 flex items-center justify-center p-1 bg-white">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(citizen.cedeaonumber || '')}`}
                alt="QR Code"
                className="w-full h-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-5 gap-8 border-t-2 border-b-2 border-gray-100 py-10">
            <div className="col-span-2">
              <div className="aspect-[3/4] border-4 border-white shadow-xl bg-gray-50 overflow-hidden rounded-lg">
                {citizen.photo_url && <img src={citizen.photo_url} className="w-full h-full object-cover" />}
              </div>
              <div className="mt-4 p-4 bg-green-50 border border-green-100 rounded">
                <p className="text-[8px] uppercase text-green-800 font-bold mb-1">Authentification Iris</p>
                <div className="flex space-x-2">
                  <div className="w-full h-1 bg-green-500 rounded" />
                  <div className="w-full h-1 bg-green-500 rounded" />
                </div>
                <p className="text-[7px] text-green-700 mt-1">Codes biométriques enregistrés</p>
              </div>
            </div>
            <div className="col-span-3 space-y-4">
              <div>
                <p className="text-[10px] uppercase text-gray-500">Numéro CNI / Cedeao</p>
                <p className="text-xl font-black font-mono tracking-wider">{citizen.cedeaonumber}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] uppercase text-gray-500">Prénom(s)</p>
                  <p className="font-bold">{citizen.prenoms}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-gray-500">Nom</p>
                  <p className="font-bold">{citizen.nom}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] uppercase text-gray-500">Date de Naiss.</p>
                  <p>{formatDate(citizen.date_naissance || '')}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-gray-500">Lieu de Naiss.</p>
                  <p>{citizen.lieu_naissance}</p>
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase text-gray-500">Adresse</p>
                <p className="text-sm">{citizen.adresse}</p>
              </div>
              <div className="pt-8 border-t border-gray-50">
                <p className="text-[10px] font-bold text-gray-400">SIGNATURE DE L'AUTORITÉ</p>
                <div className="h-16 w-32 border-b-2 border-gray-200 mt-2" />
              </div>
            </div>
          </div>

          <div className="absolute bottom-12 left-12 right-12 text-center text-[8px] text-gray-400">
            <p className="border-t pt-4">Ce document est généré par le Système Eyedentify v2.0</p>
            <p>Copyright © 2025 République du Sénégal - Tous droits réservés</p>
          </div>
        </div>
      </div>
      {/* Navigation */}
      <div className="flex items-center justify-between print:hidden">
        <button
          onClick={() => navigate('/citoyens')}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeftIcon className="w-5 h-5" />
          <span>Retour à la liste</span>
        </button>

        <div className="flex space-x-3">
          <Button
            onClick={handlePrint}
            variant="secondary"
          >
            <PrinterIcon className="w-5 h-5 mr-2" />
            <span>Imprimer</span>
          </Button>

          <Button
            onClick={handleDelete}
            variant="secondary"
            className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-100"
            disabled={isDeleting}
          >
            <TrashIcon className="w-5 h-5 mr-2" />
            <span>{isDeleting ? 'Suppression...' : 'Supprimer'}</span>
          </Button>
        </div>
      </div>

      {/* Beautiful Header */}
      <div className="text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
          className="w-20 h-20 bg-gradient-to-br from-senegal-green to-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl"
        >
          <UserIcon className="w-10 h-10 text-white" />
        </motion.div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {citizen.prenoms} {citizen.nom}
        </h1>
        <p className="text-gray-600">
          CNI: <span className="font-mono font-bold text-senegal-green">{citizen.cedeaonumber}</span>
        </p>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 print:hidden">
        {/* Photo and Biometrics */}
        <div className="space-y-6">
          {/* Photo */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <EyeIcon className="w-5 h-5 mr-2 text-senegal-green" />
              Photo d'identité
            </h3>
            <div className="aspect-[3/4] bg-gray-100 rounded-xl overflow-hidden">
              {citizen.photo_url ? (
                <img
                  src={citizen.photo_url}
                  alt={`Photo de ${citizen.prenoms} ${citizen.nom}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <UserIcon className="w-16 h-16 text-gray-400" />
                </div>
              )}
            </div>
          </motion.div>

          {/* Iris Scans */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <FingerPrintIcon className="w-5 h-5 mr-2 text-senegal-green" />
              Scans iris
            </h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                  <div className="w-8 h-8 bg-gray-400 rounded-full"></div>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Iris gauche</p>
                  <p className="text-xs text-gray-500">Qualité: 95%</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                  <div className="w-8 h-8 bg-gray-400 rounded-full"></div>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Iris droit</p>
                  <p className="text-xs text-gray-500">Qualité: 92%</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Personal Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* Identity Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center">
              <IdentificationIcon className="w-5 h-5 mr-2 text-senegal-green" />
              Informations d'identité
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Prénom(s)</label>
                  <p className="text-gray-900 font-medium">{citizen.prenoms}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Nom</label>
                  <p className="text-gray-900 font-medium">{citizen.nom}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Date de naissance</label>
                  <p className="text-gray-900">{formatDate(citizen.date_naissance || new Date().toISOString())}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Lieu de naissance</label>
                  <p className="text-gray-900">{citizen.lieu_naissance || 'N/A'}</p>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Genre</label>
                  <p className="text-gray-900">{citizen.sexe === 'M' ? 'Masculin' : 'Féminin'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Taille</label>
                  <p className="text-gray-900">{citizen.taille_cm} cm</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Profession</label>
                  <p className="text-gray-900">{citizen.profession || 'Non spécifiée'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">CNI</label>
                  <p className="text-gray-900 font-mono">{citizen.cedeaonumber}</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Contact Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center">
              <PhoneIcon className="w-5 h-5 mr-2 text-senegal-green" />
              Informations de contact
            </h3>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <PhoneIcon className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Téléphone</p>
                  <p className="text-gray-900">{citizen.telephone}</p>
                </div>
              </div>
              {citizen.email && (
                <div className="flex items-center space-x-3">
                  <EnvelopeIcon className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Email</p>
                    <p className="text-gray-900">{citizen.email}</p>
                  </div>
                </div>
              )}
              <div className="flex items-start space-x-3">
                <HomeIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-500">Adresse</p>
                  <p className="text-gray-900">{citizen.adresse}</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Enrollment Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center">
              <CalendarIcon className="w-5 h-5 mr-2 text-senegal-green" />
              Informations d'enrôlement
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Date d'enrôlement</label>
                  <p className="text-gray-900">{formatDateTime(citizen.enrolled_at || citizen.created_at || new Date().toISOString())}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Date de délivrance CNI</label>
                  <p className="text-gray-900">{formatDate(citizen.date_delivrance ? citizen.date_delivrance : new Date().toISOString())}</p>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Date d'expiration CNI</label>
                  <p className="text-gray-900">{formatDate(citizen.date_expiration ? citizen.date_expiration : new Date().toISOString())}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Autorité</label>
                  <p className="text-gray-900">{citizen.autorite || 'N/A'}</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Action Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="flex justify-center space-x-4 print:hidden"
      >
        <Button
          onClick={() => navigate('/citoyens')}
          variant="secondary"
        >
          Retour à la liste
        </Button>
        <Button
          onClick={() => navigate('/tableau-de-bord')}
          variant="primary"
        >
          Tableau de bord
        </Button>
      </motion.div>
    </div>
  );
}