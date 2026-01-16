import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CameraIcon, ChevronRightIcon, UserIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Button from '../../components/Button';
import { citizensService } from '../../services/citizensService';

const PHOTO_PREVIEW_URL = '/video_feed?stream=color';

const enrollmentSchema = z.object({
  nom: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  prenoms: z.string().min(2, 'Les prénoms doivent au moins 2 caractères'),
  date_naissance: z.string().min(1, 'La date de naissance est requise'),
  lieu_naissance: z.string().min(2, 'Le lieu de naissance est requis'),
  sexe: z.enum(['M', 'F'], { required_error: 'Le sexe est requis' }),
  taille_cm: z.number().min(50, 'Taille min 50cm').max(250, 'Taille max 250cm'),
  profession: z.string().min(2, 'La profession est requise'),
  adresse: z.string().min(10, 'L\'adresse complète est requise'),
  telephone: z.string().min(9, 'Le numéro de téléphone est invalide'),
  email: z.string().email('Email invalid').optional().or(z.literal('')),
  gdprConsent: z.boolean().refine(val => val === true, 'Le consentement est requis'),
  cedeaonumber: z.string().optional(),
});

type EnrollmentData = z.infer<typeof enrollmentSchema>;

export default function EnrollmentPhoto() {
  const [hasPhoto, setHasPhoto] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<EnrollmentData>({
    resolver: zodResolver(enrollmentSchema),
    defaultValues: {
      sexe: 'M',
      taille_cm: 170,
    }
  });

  // Load temp data if exists
  useEffect(() => {
    const saved = sessionStorage.getItem('enrollmentData');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        Object.keys(data).forEach((key) => {
          setValue(key as any, data[key]);
        });
      } catch (e) {
        console.error('Failed to parse saved data', e);
      }
    }

    const savedSession = sessionStorage.getItem('enrollmentSessionId');
    if (savedSession) setSessionId(savedSession);

    const savedPhoto = sessionStorage.getItem('enrollmentPhotoUrl');
    if (savedPhoto) {
      setPhotoUrl(savedPhoto);
      setHasPhoto(true);
    }
  }, [setValue]);

  /* =========================
     CAPTURE PHOTO
     ========================= */
  const handleCapture = async () => {
    setIsCapturing(true);

    try {
      // Create a canvas to capture the frame from the image stream
      const img = document.getElementById('camera-preview') as HTMLImageElement;
      if (!img) throw new Error('Preview element not found');

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 640;
      canvas.height = img.naturalHeight || 480;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get canvas context');

      ctx.drawImage(img, 0, 0);

      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], 'photo.jpg', { type: 'image/jpeg' });

        try {
          const result = await citizensService.uploadPhoto(file, sessionId || undefined);
          setSessionId(result.session_id);
          setPhotoUrl(result.photo_url);
          setHasPhoto(true);

          sessionStorage.setItem('enrollmentSessionId', result.session_id);
          sessionStorage.setItem('enrollmentPhotoUrl', result.photo_url);
        } catch (error: any) {
          alert(`Erreur: ${error.message}`);
        } finally {
          setIsCapturing(false);
        }
      }, 'image/jpeg', 0.9);

    } catch (error) {
      console.error(error);
      alert('Erreur lors de la capture photo');
      setIsCapturing(false);
    }
  };

  /* =========================
     CONTINUER (VERS IRIS)
     ========================= */
  const onSubmit = async (data: EnrollmentData) => {
    if (!hasPhoto || !sessionId) {
      alert('Veuillez d\'abord prendre une photo');
      return;
    }

    setIsUploading(true);

    try {
      // Generate CNI number locally for preview
      const cni = await citizensService.generateCNI();
      const enrollmentData = { ...data, cedeaonumber: cni };

      sessionStorage.setItem('enrollmentData', JSON.stringify(enrollmentData));
      navigate('/enroler/iris');
    } catch (error) {
      console.error(error);
      alert("Erreur lors de la préparation des données");
    } finally {
      setIsUploading(false);
    }
  };

  const handleRetake = () => {
    setHasPhoto(false);
    setPhotoUrl(null);
    sessionStorage.removeItem('enrollmentPhotoUrl');
  };

  // State for visual feedback
  const handleStepChange = (val: number) => {
    // Logic for step progress if needed
    console.log('Step progress:', val);
  };

  return (
    <div className="max-w-6xl mx-auto px-4">
      {/* ================= HEADER ================= */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center">
          <UserIcon className="w-8 h-8 mr-3 text-primary-600" />
          Enrôlement Citoyen
        </h1>
        <p className="text-gray-600 mt-2">
          Étape 1 sur 2 — Photo d'identité et Informations
        </p>

        {/* Progress bar */}
        <div className="mt-6">
          <div className="flex justify-between mb-2">
            <span className="text-sm font-medium text-primary-600">Progression</span>
            <span className="text-sm text-gray-500">50%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div className="bg-primary-500 h-2 rounded-full transition-all duration-700" style={{ width: '50%' }} />
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

          {/* ================= LEFT: CAMERA & PHOTO ================= */}
          <div className="space-y-6">
            <div className="glass-card overflow-hidden p-1 bg-gradient-to-br from-primary-50 to-white">
              <div className="aspect-[4/3] bg-black rounded-xl overflow-hidden relative shadow-inner">
                {/* 🎥 PREVIEW TEMPS RÉEL (FLASK FEED) */}
                {!hasPhoto && (
                  <>
                    <img
                      id="camera-preview"
                      src={PHOTO_PREVIEW_URL}
                      alt="Camera Feed"
                      className="absolute inset-0 w-full h-full object-cover z-0"
                      crossOrigin="anonymous"
                    />
                    <div className="absolute inset-8 border-2 border-dashed border-primary-400/50 rounded-2xl z-10 pointer-events-none" />
                    <div className="absolute top-4 left-4 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded animate-pulse z-20">
                      LIVE
                    </div>
                  </>
                )}

                {/* 📸 IMAGE FINALE */}
                {hasPhoto && photoUrl && (
                  <motion.img
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    src={photoUrl}
                    alt="Photo capturée"
                    className="absolute inset-0 w-full h-full object-cover z-30"
                  />
                )}

                {/* ⏳ CHARGEMENT */}
                {isCapturing && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-40 text-white">
                    <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mb-4" />
                    <p className="font-medium">Traitement de l'image...</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-center">
              {!hasPhoto ? (
                <Button
                  type="button"
                  onClick={handleCapture}
                  disabled={isCapturing}
                  variant="primary"
                  size="lg"
                  className="w-full flex justify-center items-center py-4 px-8 shadow-lg shadow-primary-200"
                >
                  <CameraIcon className="w-6 h-6 mr-2" />
                  Prendre la photo
                </Button>
              ) : (
                <Button type="button" variant="secondary" onClick={handleRetake} className="rounded-full">
                  Reprendre la photo
                </Button>
              )}
            </div>

            <div className="bg-blue-50 rounded-xl p-4 flex items-start border border-blue-100">
              <InformationCircleIcon className="w-5 h-5 text-blue-500 mr-3 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-blue-700 leading-relaxed">
                Assurez-vous que le visage est bien centré, bien éclairé et que le citoyen ne porte pas de lunettes ou de couvre-chef gênant l'identification.
              </p>
            </div>
          </div>

          {/* ================= RIGHT: DATA FORM ================= */}
          <div className="glass-card space-y-6">
            <h3 className="text-lg font-semibold text-gray-900 border-b pb-3 mb-4 flex items-center">
              <InformationCircleIcon className="w-5 h-5 mr-2 text-primary-500" />
              Informations du Citoyen
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Prénoms</label>
                <input {...register('prenoms')} className="input-field py-2" placeholder="Ex: Mouhamadou" />
                {errors.prenoms && <p className="text-red-500 text-[10px] mt-1">{errors.prenoms.message}</p>}
              </div>
              <div className="col-span-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Nom</label>
                <input {...register('nom')} className="input-field py-2" placeholder="Ex: DIOP" />
                {errors.nom && <p className="text-red-500 text-[10px] mt-1">{errors.nom.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Date de naissance</label>
                <input {...register('date_naissance')} type="date" className="input-field py-2" />
                {errors.date_naissance && <p className="text-red-500 text-[10px] mt-1">{errors.date_naissance.message}</p>}
              </div>
              <div className="col-span-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Lieu de naissance</label>
                <input {...register('lieu_naissance')} className="input-field py-2" placeholder="Ex: Saint-Louis" />
                {errors.lieu_naissance && <p className="text-red-500 text-[10px] mt-1">{errors.lieu_naissance.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Sexe</label>
                <select {...register('sexe')} className="input-field py-2">
                  <option value="M">Masc.</option>
                  <option value="F">Fém.</option>
                </select>
              </div>
              <div className="col-span-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Taille (cm)</label>
                <input {...register('taille_cm', { valueAsNumber: true })} type="number" className="input-field py-2" />
              </div>
              <div className="col-span-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Profession</label>
                <input {...register('profession')} className="input-field py-2" placeholder="Métier" />
              </div>
            </div>

            <div className="bg-amber-50 rounded-xl p-3 border border-amber-100 mb-2">
              <label className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-1 block">Numéro d'identité (CNI)</label>
              <input
                {...register('cedeaonumber')}
                className="input-field py-2 bg-white border-amber-200"
                placeholder="Laisser vide pour un enfant ou citoyen sans ID"
              />
              <p className="text-[9px] text-amber-600 mt-1 italic">
                * Si laissé vide, le système générera un numéro temporaire unique.
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Adresse Résidence</label>
              <input {...register('adresse')} className="input-field py-2" placeholder="Ex: Rue 10, Dakar" />
              {errors.adresse && <p className="text-red-500 text-[10px] mt-1">{errors.adresse.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Téléphone</label>
                <input {...register('telephone')} className="input-field py-2" placeholder="+221 ..." />
              </div>
              <div className="col-span-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Email</label>
                <input {...register('email')} className="input-field py-2" placeholder="email@ext.com" />
              </div>
            </div>

            <div className="pt-2">
              <label className="flex items-start space-x-3 cursor-pointer">
                <input {...register('gdprConsent')} type="checkbox" className="w-5 h-5 text-primary-600 rounded mt-0.5" />
                <span className="text-[10px] text-gray-500 leading-tight">
                  J'autorise la collecte des données biométriques et personnelles pour l'établissement du titre d'identité.
                </span>
              </label>
              {errors.gdprConsent && <p className="text-red-500 text-[10px] mt-1">{errors.gdprConsent.message}</p>}
            </div>
          </div>
        </div>

        {/* ================= FOOTER ACTIONS ================= */}
        <div className="flex justify-end pt-4 border-t">
          <Button
            type="submit"
            disabled={!hasPhoto || isUploading}
            loading={isUploading}
            variant="primary"
            size="lg"
            className="rounded-xl px-10 group"
          >
            <span>Continuer vers le scan Iris</span>
            <ChevronRightIcon className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
          </Button>
        </div>
      </form>
    </div>
  );
}
