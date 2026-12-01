import { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Camera, Image, Mic, MapPin, Send, X, Zap, Loader,
  CheckCircle, AlertCircle, RefreshCw, ArrowRight,
} from '../components/Icon';
import toast from 'react-hot-toast';
import api from '../api';
import MapView from '../components/MapView';
import { Skeleton } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useFeatures } from '../context/FeaturesContext';
import { extractGpsFromImage } from '../utils/exif';
import { formatDate } from '../utils';

const DEFAULT_CENTER = { lat: 12.9116, lng: 77.6389 };

export default function Report() {
  const { user } = useAuth();
  const { isEnabled, loading: featuresLoading } = useFeatures();
  const geoEnabled = isEnabled('geo');
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const videoRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const [categories, setCategories] = useState([]);
  const [issueTypes, setIssueTypes] = useState({});
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    issueType: '',
    priority: 'Normal',
    address: '',
    transcript: '',
  });

  const [coords, setCoords] = useState(DEFAULT_CENTER);
  const [ward, setWard] = useState(null);
  const [wardStatus, setWardStatus] = useState('idle');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioPreview, setAudioPreview] = useState(null);
  const [transcribing, setTranscribing] = useState(false);
  const [recording, setRecording] = useState(false);
  const [nearby, setNearby] = useState([]);
  const [ack, setAck] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [metaLoading, setMetaLoading] = useState(true);
  const [gpsLabel, setGpsLabel] = useState('Locating…');

  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiApplied, setAiApplied] = useState(false);
  const [aiHighlight, setAiHighlight] = useState(false);

  const categoriesRef = useRef([]);
  const issueTypesRef = useRef({});

  useEffect(() => {
    if (!user || featuresLoading) return;
    setMetaLoading(true);
    api.get('/issues/meta/categories')
      .then((res) => {
        const cats = res.data.categories || [];
        const types = res.data.issueTypes || {};
        setCategories(cats);
        setIssueTypes(types);
        categoriesRef.current = cats;
        issueTypesRef.current = types;

        setForm((f) => {
          if (!f.category && cats.length > 0) {
            const firstCat = cats[0];
            return {
              ...f,
              category: firstCat,
              issueType: (types[firstCat] || ['General Complaint'])[0],
            };
          }
          return f;
        });
      })
      .catch(() => {
        setCategories([]);
        setIssueTypes({});
      })
      .finally(() => setMetaLoading(false));

    if (!geoEnabled) {
      setGpsLabel('Geo disabled · demo location');
      setCoords(DEFAULT_CENTER);
      return;
    }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setCoords(next);
          setGpsLabel('GPS locked');
        },
        () => {
          setGpsLabel('Using demo location (HSR Layout)');
          setCoords(DEFAULT_CENTER);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    } else {
      setGpsLabel('Geolocation unavailable · demo location');
    }
  }, [user, geoEnabled, featuresLoading]);

  useEffect(() => {
    if (!coords || !geoEnabled || featuresLoading) return;
    setWardStatus('loading');
    api
      .get('/wards/resolve', { params: coords })
      .then((res) => {
        setWard(res.data.ward);
        setWardStatus('found');
      })
      .catch(() => {
        setWard(null);
        setWardStatus('outside');
      });
    api
      .get('/issues/nearby', { params: { ...coords, radius: 50 } })
      .then((res) => setNearby(res.data.issues))
      .catch(() => setNearby([]));
  }, [coords.lat, coords.lng, geoEnabled, featuresLoading]);

  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function onCategoryChange(category) {
    const types = issueTypes[category] || ['General Complaint'];
    setForm((f) => ({ ...f, category, issueType: types[0] }));
  }

  async function analyzeWithAI(file) {
    if (!file) return;
    setAnalyzing(true);
    setAiResult(null);
    setAiApplied(false);
    setError('');

    try {
      const formData = new FormData();
      formData.append('image', file);

      const res = await api.post('/analyze-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success && res.data.analysis) {
        const analysis = res.data.analysis;
        setAiResult(analysis);

        const currentCats = categoriesRef.current.length ? categoriesRef.current : categories;
        const currentTypes = Object.keys(issueTypesRef.current).length ? issueTypesRef.current : issueTypes;

        let matchedCategory = currentCats.find(
          (c) => c.toLowerCase() === (analysis.category || '').toLowerCase()
        );
        if (!matchedCategory) {
          matchedCategory = currentCats.find(
            (c) =>
              c.toLowerCase().includes((analysis.category || '').toLowerCase()) ||
              (analysis.category || '').toLowerCase().includes(c.toLowerCase())
          );
        }
        if (!matchedCategory && currentCats.length > 0) {
          matchedCategory = currentCats[0];
        }

        const availableTypes = currentTypes[matchedCategory] || ['General Complaint'];
        let matchedType = availableTypes.find(
          (t) => t.toLowerCase() === (analysis.issueType || '').toLowerCase()
        );
        if (!matchedType) {
          matchedType = availableTypes.find(
            (t) =>
              t.toLowerCase().includes((analysis.issueType || '').toLowerCase()) ||
              (analysis.issueType || '').toLowerCase().includes(t.toLowerCase())
          );
        }
        if (!matchedType && availableTypes.length > 0) {
          matchedType = availableTypes[0];
        }

        setForm((f) => ({
          ...f,
          title: analysis.title || f.title,
          description: analysis.description || f.description,
          category: matchedCategory || f.category,
          issueType: matchedType || f.issueType,
          priority: ['Normal', 'High', 'Critical'].includes(analysis.priority)
            ? analysis.priority
            : f.priority,
          address: (!f.address && analysis.suggestedAddress)
            ? analysis.suggestedAddress
            : f.address,
        }));

        setAiApplied(true);

        setAiHighlight(true);
        setTimeout(() => setAiHighlight(false), 2500);
      } else {
        setError(res.data.error || 'Could not detect details from image');
      }
    } catch (err) {
      console.error('Image analysis error:', err);
      setError(err.response?.data?.message || 'Image scanning service temporarily unavailable');
    } finally {
      setAnalyzing(false);
    }
  }

  async function applyPhoto(file) {
    if (!file) return;
    setPhoto(file);
    setPhotoPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });

    if (isEnabled('geo') && isEnabled('media')) {
      try {
        const gps = await extractGpsFromImage(file);
        if (gps) {
          setCoords(gps);
          setGpsLabel('GPS from photo EXIF');
        }
      } catch {
      }
    }

    analyzeWithAI(file);
  }

  function onPhotoChange(e) {
    const file = e.target.files?.[0];
    if (file) applyPhoto(file);
    e.target.value = '';
  }

  function handleDragOver(e) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(e) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      applyPhoto(file);
    }
  }

  function removePhoto() {
    setPhoto(null);
    setPhotoPreview(null);
    setAiResult(null);
    setAiApplied(false);
  }

  function stopCamera() {
    cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
    cameraStreamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  function closeCamera() {
    stopCamera();
    setCameraOpen(false);
  }

  async function openCamera() {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera is not supported in this browser. Please upload an image file.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      cameraStreamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setError('Camera permission is needed to capture a photo. You can still choose a file.');
    }
  }

  useEffect(() => {
    if (!cameraOpen || !cameraStreamRef.current || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = cameraStreamRef.current;
    video.play().catch(() => { });
  }, [cameraOpen]);

  useEffect(() => () => stopCamera(), []);

  function takePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
        applyPhoto(file);
        closeCamera();
      },
      'image/jpeg',
      0.92
    );
  }

  function clearAudio() {
    setAudioBlob(null);
    setAudioPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setForm((f) => ({ ...f, transcript: '' }));
    setTranscribing(false);
  }

  async function transcribeVoiceNote(blob) {
    if (!blob) return;
    setTranscribing(true);
    setError('');
    try {
      const data = new FormData();
      data.append('audio', blob, 'voice-note.webm');
      const res = await api.post('/transcribe-audio', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.success) {
        const text = (res.data.transcript || '').trim();
        setForm((f) => ({
          ...f,
          transcript: text,
          description: f.description?.trim() ? f.description : text,
        }));
      } else {
        setError(res.data.error || 'Could not convert voice to English text');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Voice transcription temporarily unavailable');
    } finally {
      setTranscribing(false);
    }
  }

  async function toggleRecording() {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioPreview((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        stream.getTracks().forEach((t) => t.stop());
        transcribeVoiceNote(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError('Microphone permission is needed for voice notes');
    }
  }

  async function submit(forceNew = false) {
    setError('');
    if (isEnabled('geo') && !ward) {
      setError('Please position the map pin inside a CivicLens serviced ward before submitting.');
      return;
    }
    setLoading(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, v));
      data.append('lat', String(coords.lat));
      data.append('lng', String(coords.lng));
      if (forceNew) data.append('forceNew', 'true');
      if (photo) data.append('photo', photo);
      if (audioBlob) data.append('audio', audioBlob, 'voice-note.webm');

      const res = await api.post('/issues', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAck(res.data.acknowledgement);
      setNearby([]);
    } catch (err) {
      if (err.response?.status === 409) {
        const msg =
          err.response.data.message ||
          'Similar request already exists nearby.';
        setNearby(err.response.data.nearby || []);
        setError(msg);
        toast.error(msg, { id: 'duplicate-alert' });
      } else {
        setError(err.response?.data?.message || 'Could not submit grievance');
      }
    } finally {
      setLoading(false);
    }
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-soft">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-sky text-civic">
            <MapPin size={28} />
          </div>
          <h2 className="text-xl font-bold text-ink">Sign In to Report Grievances</h2>
          <p className="mt-2 text-sm text-muted">
            Citizens and ward residents can report civic problems, track resolutions, and get SLA updates.
          </p>
          <Link to="/login" className="mt-5 inline-block cl-btn-primary !min-h-[44px] !px-8">
            Sign In with Mobile
          </Link>
        </div>
      </div>
    );
  }

  if (ack) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
          <div className="bg-success px-6 py-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20">
                <CheckCircle size={24} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/80">Grievance registered</p>
                <h1 className="text-xl font-bold tracking-tight">Official acknowledgement</h1>
              </div>
            </div>
          </div>
          <div className="p-6">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between rounded-xl bg-canvas px-4 py-3">
                <dt className="text-muted font-medium">Ticket ID</dt>
                <dd className="font-mono font-bold text-civic text-base">{ack.ticketId}</dd>
              </div>
              <div className="flex justify-between rounded-xl bg-canvas px-4 py-3">
                <dt className="text-muted font-medium">Ward Jurisidiction</dt>
                <dd className="font-semibold text-ink">{ack.ward}</dd>
              </div>
              <div className="flex justify-between rounded-xl bg-canvas px-4 py-3">
                <dt className="text-muted font-medium">Assigned Officer</dt>
                <dd className="font-semibold text-ink">{ack.officer || 'Ward Junior Engineer'}</dd>
              </div>
              {ack.department && (
                <div className="flex justify-between rounded-xl bg-canvas px-4 py-3">
                  <dt className="text-muted font-medium">Department</dt>
                  <dd className="font-semibold text-ink">{ack.department}</dd>
                </div>
              )}
              {isEnabled('sla') && ack.slaDeadline && (
                <div className="flex justify-between rounded-xl bg-canvas px-4 py-3">
                  <dt className="text-muted font-medium">SLA Resolution Target</dt>
                  <dd className="font-semibold text-ink">{formatDate(ack.slaDeadline)}</dd>
                </div>
              )}
              {isEnabled('contractor') && (
                <>
                  <div className="flex justify-between rounded-xl bg-canvas px-4 py-3">
                    <dt className="text-muted font-medium">Work Order</dt>
                    <dd className="font-mono font-semibold">{ack.workOrderId}</dd>
                  </div>
                  <div className="flex justify-between rounded-xl bg-canvas px-4 py-3">
                    <dt className="text-muted font-medium">Empaneled Contractor</dt>
                    <dd className="font-semibold">{ack.contractorName}</dd>
                  </div>
                </>
              )}
              {isEnabled('budget') && ack.annualBudgetCr != null && (
                <div className="flex justify-between rounded-xl border border-line bg-canvas px-4 py-3">
                  <dt className="text-muted font-medium">Ward Budget Utilization</dt>
                  <dd className="font-semibold text-ink">₹{ack.utilizedBudgetCr} Cr / ₹{ack.annualBudgetCr} Cr</dd>
                </div>
              )}
            </dl>
            <div className="mt-5 rounded-xl bg-sky/30 p-3.5 text-xs text-civic-dark flex items-center gap-2">
              <Zap size={16} className="shrink-0 text-civic" />
              <span>You will receive live SMS and in-app notifications as the status changes.</span>
            </div>
            <button
              onClick={() => navigate('/my-issues')}
              className="mt-5 w-full cl-btn-primary !min-h-[46px] text-base"
            >
              Track in My Issues <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-5">
        <div className="flex items-center justify-between pb-1">
          <div>
            <h1 className="text-2xl font-bold text-ink">Report Grievance</h1>
            <p className="text-xs text-muted">Submit an issue for municipal inspection and resolution.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky px-3 py-1 text-xs font-semibold text-civic shrink-0">
            <MapPin size={12} /> {gpsLabel}
          </span>
        </div>

        {isEnabled('media') && (
          <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
                1. Upload or Capture Photo
              </h2>
              {analyzing && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-purple-600 animate-pulse">
                  <Loader size={12} className="animate-spin" /> Analyzing image...
                </span>
              )}
            </div>

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`relative overflow-hidden rounded-xl border-2 border-dashed p-4 text-center transition-all ${isDragging
                  ? 'border-civic bg-sky/20 scale-[1.01]'
                  : photoPreview
                    ? 'border-line bg-canvas/40'
                    : 'border-line hover:border-civic/40 bg-canvas/20'
                }`}
            >
              {photoPreview ? (
                <div className="relative mx-auto max-h-64 overflow-hidden rounded-lg">
                  <img
                    src={photoPreview}
                    alt="Civic Issue Preview"
                    className="mx-auto max-h-64 w-full object-cover rounded-lg shadow-sm"
                  />

                  {analyzing && (
                    <>
                      <div className="ai-scanner-line" />
                      <div className="absolute inset-0 bg-indigo-900/20 backdrop-blur-[1px] flex flex-col items-center justify-center text-white p-4">
                        <div className="flex items-center gap-2 rounded-full bg-black/70 px-4 py-2 backdrop-blur-md shadow-xl">
                          <Loader size={16} className="animate-spin text-sky" />
                          <span className="text-sm font-semibold">Analyzing image...</span>
                        </div>
                        <p className="mt-2 text-xs text-white/90 drop-shadow">
                          Detecting category, hazard type, severity, and description
                        </p>
                      </div>
                    </>
                  )}

                  {!analyzing && (
                    <button
                      type="button"
                      onClick={removePhoto}
                      title="Remove image"
                      className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white transition hover:bg-black/80"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              ) : (
                <div className="py-6">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky text-civic">
                    <Camera size={26} />
                  </div>
                  <p className="text-sm font-semibold text-ink">
                    Drop image here, capture with camera, or browse
                  </p>
                  <p className="mt-1 text-xs text-muted max-w-sm mx-auto">
                    Upload a photo to automatically detect the issue type, title, and description.
                  </p>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={openCamera}
                  disabled={analyzing}
                  className="cl-btn-primary !min-h-[38px]"
                >
                  <Camera size={16} /> Open Camera
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={analyzing}
                  className="cl-btn-ghost !min-h-[38px]"
                >
                  <Image size={16} /> Choose File
                </button>
                {photo && !analyzing && (
                  <button
                    type="button"
                    onClick={() => analyzeWithAI(photo)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3.5 py-2 text-xs font-bold text-ink transition hover:bg-mist"
                  >
                    <RefreshCw size={13} /> Re-analyze Image
                  </button>
                )}
              </div>

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onPhotoChange}
              />
            </div>

            {aiApplied && aiResult && !analyzing && (
              <div className="mt-4 rounded-xl border border-success/25 bg-success-soft p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-success text-white">
                      <CheckCircle size={13} />
                    </div>
                    <span className="text-sm font-bold text-ink">
                      Details detected from photo
                    </span>
                  </div>
                  <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-bold text-success">
                    {aiResult.confidence}% match
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  <span className="font-semibold">Detected:</span>
                  <span className="rounded-md bg-white px-2 py-0.5 font-bold shadow-xs">
                    {aiResult.category}
                  </span>
                  <span>:</span>
                  <span className="rounded-md bg-white px-2 py-0.5 font-bold shadow-xs">
                    {aiResult.issueType}
                  </span>
                  <span>•</span>
                  <span className="rounded-md bg-white px-2 py-0.5 font-bold shadow-xs">
                    {aiResult.priority} Priority
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {cameraOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
            <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-ink shadow-2xl">
              <div className="flex items-center justify-between px-5 py-3.5 text-white border-b border-white/10">
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Camera size={16} /> Snap Civic Issue
                </div>
                <button
                  type="button"
                  onClick={closeCamera}
                  className="rounded-lg p-1.5 hover:bg-white/10"
                >
                  <X size={18} />
                </button>
              </div>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="aspect-[4/3] w-full bg-black object-cover"
              />
              <div className="flex items-center justify-center gap-3 p-4 bg-ink/90">
                <button
                  type="button"
                  onClick={closeCamera}
                  className="rounded-xl border border-white/20 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={takePhoto}
                  className="cl-btn-primary !min-h-[42px] !px-6"
                >
                  <Camera size={16} /> Capture & Auto-Fill
                </button>
              </div>
            </div>
          </div>
        )}

        {isEnabled('media') && (
          <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
                Voice Note (Optional)
              </h2>
              {audioBlob && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                  <CheckCircle size={12} /> Audio attached
                </span>
              )}
            </div>
            <p className="mb-3 text-xs text-muted">
              Record in any language. We convert it to English text and keep the MP3 with your report.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={toggleRecording}
                disabled={transcribing}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${recording
                    ? 'bg-red-500 text-white shadow-lg shadow-red-200 animate-pulse'
                    : 'border border-mist text-ink hover:border-civic/40 hover:bg-sky/30'
                  }`}
              >
                <Mic size={16} /> {recording ? 'Stop Recording' : 'Record Voice Description'}
              </button>
              {audioBlob && (
                <button
                  type="button"
                  onClick={clearAudio}
                  className="text-xs text-muted hover:text-red-500"
                >
                  Remove audio
                </button>
              )}
            </div>

            {audioPreview && (
              <div className="mt-4 rounded-xl border border-mist bg-canvas p-3">
                <audio controls preload="metadata" className="w-full" src={audioPreview}>
                  Your browser does not support audio playback.
                </audio>

                <div className="mt-3 border-t border-mist pt-3">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted">
                      English transcript
                    </p>
                    {transcribing && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-civic">
                        <Loader size={12} className="animate-spin" /> Converting…
                      </span>
                    )}
                    {!transcribing && form.transcript && (
                      <button
                        type="button"
                        onClick={() => transcribeVoiceNote(audioBlob)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-civic hover:underline"
                      >
                        <RefreshCw size={12} /> Re-transcribe
                      </button>
                    )}
                  </div>
                  {transcribing ? (
                    <p className="text-sm text-muted">Listening and converting voice to English…</p>
                  ) : form.transcript ? (
                    <textarea
                      className="cl-input min-h-[88px] text-sm"
                      value={form.transcript}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, transcript: e.target.value }))
                      }
                      placeholder="English transcript"
                    />
                  ) : (
                    <p className="text-sm text-muted">
                      No speech detected yet. Re-record or edit after transcription.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
              2. Issue Details {aiApplied && <span className="text-civic lowercase font-normal">(detected from photo)</span>}
            </h2>
            {aiApplied && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <CheckCircle size={12} /> Detected
              </span>
            )}
          </div>

          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {metaLoading ? (
                <>
                  <div>
                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                      Category
                    </span>
                    <Skeleton className="h-11 w-full" />
                  </div>
                  <div>
                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                      Issue Type
                    </span>
                    <Skeleton className="h-11 w-full" />
                  </div>
                </>
              ) : (
                <>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                      Category
                    </span>
                    <select
                      className={`cl-input ${aiHighlight ? 'ai-field-highlight' : ''}`}
                      value={form.category}
                      onChange={(e) => onCategoryChange(e.target.value)}
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                      Issue Type
                    </span>
                    <select
                      className={`cl-input ${aiHighlight ? 'ai-field-highlight' : ''}`}
                      value={form.issueType}
                      onChange={(e) => update('issueType', e.target.value)}
                    >
                      {(issueTypes[form.category] || ['General Complaint']).map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                Issue Title
              </span>
              <input
                className={`cl-input font-medium ${aiHighlight ? 'ai-field-highlight' : ''}`}
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                placeholder="Short descriptive summary"
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                Detailed Description
              </span>
              <textarea
                className={`cl-input !min-h-24 ${aiHighlight ? 'ai-field-highlight' : ''}`}
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                placeholder="What is wrong, the extent of hazard, and exact location specifics..."
                required
              />
            </label>

            <div>
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                Priority
              </span>
              <div className="flex gap-2">
                {['Normal', 'High', 'Critical'].map((p) => {
                  const active = form.priority === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => update('priority', p)}
                      className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${active
                          ? p === 'Critical'
                            ? 'bg-red-500 text-white shadow-sm'
                            : p === 'High'
                              ? 'bg-amber-500 text-white shadow-sm'
                              : 'bg-civic text-white shadow-sm'
                          : 'border border-line bg-canvas/60 text-muted hover:bg-canvas'
                        }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                Landmark / Street Address
              </span>
              <input
                className={`cl-input ${aiHighlight ? 'ai-field-highlight' : ''}`}
                value={form.address}
                onChange={(e) => update('address', e.target.value)}
                placeholder="e.g. Opposite Metro Pillar 142, 5th Main"
              />
            </label>
          </div>
        </div>

        <div
          className={`rounded-2xl p-4.5 border transition-all ${wardStatus === 'outside'
              ? 'border-red-200 bg-red-50/80 text-ink'
              : 'border-emerald-200 bg-emerald-50/80 text-ink'
            }`}
        >
          {wardStatus === 'found' && ward ? (
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Ward Jurisdiction Match
                </div>
                <div className="text-base font-bold text-ink mt-0.5">
                  {ward.corpShort ? `${ward.corpShort} · ` : ''}Ward {ward.wardCode || ward.number} ·{' '}
                  {ward.name} {ward.nameKn ? `(${ward.nameKn})` : ''}
                </div>
                <div className="text-xs text-muted mt-0.5">
                  {ward.area}
                  {ward.corporation ? ` • ${ward.corporation}` : ''}
                </div>
                <div className="mt-1.5 text-xs font-semibold text-civic">
                  Officer in charge: {ward.officerName || 'Ward Assistant Executive Engineer'}
                </div>
              </div>
              <span className="rounded-full bg-emerald-100 p-1 text-emerald-700">
                <CheckCircle size={18} />
              </span>
            </div>
          ) : wardStatus === 'outside' ? (
            <div>
              <div className="flex items-center gap-1.5 font-bold text-red-600 text-sm">
                <AlertCircle size={16} /> Outside CivicLens Service Area
              </div>
              <div className="text-xs text-muted mt-1">
                Move the map pin into an active ward (demo includes HSR Layout, Koramangala, BTM, Jayanagar, Indiranagar).
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted">
              <Loader size={15} className="animate-spin text-civic" /> Resolving ward jurisdiction…
            </div>
          )}
        </div>

        {nearby.length > 0 && (
          <div
            role="alert"
            className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4.5 shadow-soft"
          >
            <p className="text-sm font-bold uppercase tracking-wide text-amber-950">
              Alert — Similar request already exists
            </p>
            <p className="mt-1 text-xs text-amber-900">
              Open tickets were found within 50 m of this pin. Upvote an existing report, or submit a new ticket anyway.
            </p>
            <ul className="mt-3 space-y-2">
              {nearby.map((n) => (
                <li
                  key={n.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 shadow-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-xs text-ink">
                      {n.ticketId} · {n.title}
                    </div>
                    <div className="text-[11px] text-muted">
                      {n.distanceMeters} m away · {n.upvoteCount} affected · {n.category}
                    </div>
                  </div>
                  <Link
                    to={`/issues/${n.id}`}
                    className="shrink-0 text-civic text-xs font-bold hover:underline"
                  >
                    View & Upvote
                  </Link>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => submit(true)}
              className="mt-3 inline-flex items-center rounded-lg bg-amber-900 px-3 py-2 text-xs font-bold text-white hover:bg-amber-950"
            >
              Submit new ticket anyway
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          disabled={loading || metaLoading || analyzing || (isEnabled('geo') && !ward)}
          onClick={() => submit(false)}
          className="cl-btn-primary w-full !min-h-[50px] !text-[16px] shadow-lg shadow-civic/25 transition hover:shadow-xl hover:shadow-civic/35"
        >
          {loading ? (
            <>
              <Loader size={18} className="animate-spin" /> Registering Ticket…
            </>
          ) : (
            <>
              <Send size={18} /> Submit Official Grievance
            </>
          )}
        </button>
      </div>

      {isEnabled('geo') && (
        <div className="space-y-3 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-line bg-white p-3 shadow-soft">
            <div className="flex items-center justify-between px-2 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted">
                Pinpoint Location
              </span>
              <span className="text-xs text-muted">Tap map or drag pin</span>
            </div>
            <MapView
              issues={nearby}
              center={[coords.lat, coords.lng]}
              userLocation={[coords.lat, coords.lng]}
              height="500px"
              onLocationChange={(next) => {
                setCoords(next);
                setGpsLabel('Pin moved on map');
              }}
            />
          </div>
          <p className="rounded-xl bg-white/90 p-3 text-xs text-muted shadow-soft border border-line">
            Photos taken with GPS enabled automatically locate the pin. Or simply tap the map to fine-tune the exact location.
          </p>
        </div>
      )}
    </div>
  );
}
