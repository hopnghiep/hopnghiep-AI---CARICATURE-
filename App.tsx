
import React, { useState, useRef, useEffect, createContext, useContext, useCallback } from 'react';
import { motion, Reorder, AnimatePresence } from "motion/react";
import { Trash2 } from 'lucide-react';
import Cropper, { Area } from 'react-easy-crop';
import { generateCaricature, generateRealisticImage, detectFacialFeatures } from './services/geminiService';
import { getCroppedAndFilteredImg } from './utils/imageUtils';

type Language = 'en' | 'vi';

const t: any = {
  appTitle: { en: "AI-CARICATURE", vi: "AI-CARICATURE" },
  upload: { en: "UPLOAD PORTRAIT", vi: "TẢI ẢNH CHÂN DUNG" },
  generate: { en: "GENERATE", vi: "TẠO BIẾM HỌA" },
  update: { en: "REFINE", vi: "TINH CHỈNH" },
  download: { en: "DOWNLOAD", vi: "TẢI VỀ" },
  reset: { en: "RESET", vi: "LÀM MỚI" },
  style: { en: "STYLE", vi: "PHONG CÁCH" },
  exaggeration: { en: "GLOBAL", vi: "TỔNG THỂ" },
  features: { en: "FACIAL TUNING", vi: "BỘ PHẬN" },
  postProcess: { en: "FILTERS", vi: "BỘ LỌC" },
  brightness: { en: "BRIGHT", vi: "SÁNG" },
  contrast: { en: "CONTRAST", vi: "T.PHẢN" },
  saturation: { en: "SATURATE", vi: "BÃO HÒA" },
  blur: { en: "BLUR", vi: "MỜ" },
  processing: { en: "CREATING...", vi: "ĐANG TẠO..." },
  crop: { en: "CROP", vi: "CẮT" },
  saveCrop: { en: "APPLY", vi: "ÁP DỤNG" },
  cancel: { en: "CANCEL", vi: "HỦY" },
  editHint: { en: "Adjust and click 'Refine' to update.", vi: "Điều chỉnh và nhấn 'Tinh chỉnh' để cập nhật." },
  unlockFacial: { en: "Manual Mode", vi: "Chế độ thủ công" },
  uploadIllust: { en: "REF", vi: "MẪU" },
  bgRef: { en: "BACKGROUND TOOLS", vi: "CÔNG CỤ NỀN" },
  bgPrompt: { en: "BG PROMPT", vi: "MÔ TẢ NỀN" },
  bgLink: { en: "PINTEREST LINK / URL", vi: "LINK PINTEREST / URL" },
  portraitLink: { en: "PINTEREST LINK / URL", vi: "LINK PINTEREST / URL" },
  generateBg: { en: "GENERATE BG", vi: "TẠO NỀN" },
  resultCaricature: { en: "KẾT QUẢ BIẾM HỌA", vi: "KẾT QUẢ BIẾM HỌA" },
  resultBg: { en: "KẾT QUẢ TẠO NỀN", vi: "KẾT QUẢ TẠO NỀN" },
  visitPinterest: { en: "Pinterest", vi: "Pinterest" },
  compare: { en: "Compare", vi: "So sánh" },
  original: { en: "Original", vi: "Ảnh gốc" },
  caricature: { en: "Result", vi: "Kết quả" },
  camera: { en: "Camera", vi: "Máy ảnh" },
  takePhoto: { en: "Take photo", vi: "Chụp ảnh" },
  detecting: { en: "Analyzing face...", vi: "Đang phân tích..." },
  smartDetect: { en: "AI nhận diện", vi: "AI nhận diện" },
  addComponent: { en: "Add component", vi: "Thêm thành phần" },
  save: { en: "Save", vi: "Lưu" },
  move: { en: "Move to", vi: "Di chuyển" },
  before: { en: "Before", vi: "Trước" },
  after: { en: "After", vi: "Sau" },
  userRequest: { en: "SPECIAL REQUESTS", vi: "YÊU CẦU RIÊNG" },
  userRequestPlaceholder: { en: "e.g., add a crown, big cigar...", vi: "VD: thêm vương miện, xì gà..." },
  replaceOriginal: { en: "USE AS SOURCE", vi: "DÙNG LÀM ẢNH GỐC" },
  exportProject: { en: "Export Project", vi: "Xuất Dự Án" },
  importProject: { en: "Import Project", vi: "Nhập Dự Án" },
  history: { en: "HISTORY", vi: "LỊCH SỬ" },
  clearHistory: { en: "CLEAR", vi: "XÓA" },
  clearConfirmTitle: { en: "Clear History?", vi: "Xóa Lịch Sử?" },
  clearConfirmDesc: { en: "Are you sure you want to delete all caricature history? This action cannot be undone.", vi: "Bạn có chắc chắn muốn xóa toàn bộ lịch sử biếm họa? Hành động này không thể hoàn tác." },
  apply: { en: "APPLY SETTINGS", vi: "DÙNG LẠI CÀI ĐẶT" },
  updateRequest: { en: "UPDATE", vi: "CẬP NHẬT" },
  back: { en: "BACK", vi: "TRỞ VỀ" },
};

const FACE_PARTS = [
  { id: 'head', en: 'Head Structure', vi: 'Đầu', icon: '👤', desc: { en: 'Basic skull and jaw structure', vi: 'Cấu trúc khuôn mặt và quai hàm' } },
  { id: 'hair', en: 'Head Hair', vi: 'Tóc', icon: '💇', desc: { en: 'Top of head hair volume and style', vi: 'Kiểu tóc và độ dày tóc da đầu' } },
  { id: 'forehead', en: 'Forehead', vi: 'Trán', icon: '🧠', desc: { en: 'Forehead height and prominence', vi: 'Độ cao và độ rộng của vùng trán' } },
  { id: 'eyes', en: 'Eyes', vi: 'Mắt', icon: '👀', desc: { en: 'Eye size, shape and expression', vi: 'Kích thước và hình dáng đôi mắt' } },
  { id: 'eyebrows', en: 'Eyebrows', vi: 'Lông mày', icon: '〰️', desc: { en: 'Eyebrow thickness and arch', vi: 'Độ dày và đường cong lông mày' } },
  { id: 'nose', en: 'Nose', vi: 'Mũi', icon: '👃', desc: { en: 'Nose length, tip shape and bridge', vi: 'Độ dài và hình dáng sống mũi, cánh mũi' } },
  { id: 'mouth', en: 'Mouth', vi: 'Miệng', icon: '👄', desc: { en: 'Mouth width and resting expression', vi: 'Độ rộng miệng và biểu cảm cơ bản' } },
  { id: 'lips', en: 'Lips', vi: 'Môi', icon: '💋', desc: { en: 'Lip thickness and definition', vi: 'Độ dày và đường nét đôi môi' } },
  { id: 'chin', en: 'Chin', vi: 'Cằm', icon: '👤', desc: { en: 'Chin point and lower jaw prominence', vi: 'Độ nhô và hình dáng của cằm' } },
  { id: 'cheeks', en: 'Cheeks', vi: 'Gò má', icon: '😊', desc: { en: 'Cheekbone height and fullness', vi: 'Độ cao và độ đầy đặn của gò má' } },
  { id: 'ears', en: 'Ears', vi: 'Tai', icon: '👂', desc: { en: 'Ear size and outward projection', vi: 'Kích thước và độ vểnh của tai' } },
  { id: 'moustache', en: 'Moustache/Ria mép', vi: 'Râu mép', icon: '👨', desc: { en: 'Upper lip facial hair (ria mép)', vi: 'Chiều dài và độ dày của râu mép (ria)' } },
  { id: 'sideburns', en: 'Sideburns & Jaw Beard', vi: 'Râu quai nón', icon: '🧔', desc: { en: 'Beard along cheeks and jawline (râu quai nón)', vi: 'Độ đậm và bao phủ của râu quai nón' } },
  { id: 'goatee', en: 'Goatee/Chin Beard', vi: 'Râu cằm', icon: '🐐', desc: { en: 'Small beard on the chin (râu cằm)', vi: 'Độ dài và hình dáng của râu cằm' } },
  { id: 'neck', en: 'Neck', vi: 'Cổ', icon: '🦒', desc: { en: 'Neck length and thickness', vi: 'Độ dài và độ rộng của vùng cổ' } },
  { id: 'shoulders', en: 'Shoulders', vi: 'Vai', icon: '💪', desc: { en: 'Shoulder width and posture', vi: 'Chiều rộng và dáng vai' } },
  { id: 'glasses', en: 'Eyeglasses', vi: 'Mắt kiếng', icon: '👓', desc: { en: 'Eyewear style and exaggeration', vi: 'Kiểu dáng và độ lớn của mắt kính' } },
  { id: 'wrinkles', en: 'Wrinkles', vi: 'Nếp nhăn', icon: '👴', desc: { en: 'Age lines and skin textures', vi: 'Nếp nhăn tuổi tác và kết cấu da' } },
  { id: 'smile', en: 'Smile/Expression', vi: 'Biểu cảm', icon: '😁', desc: { en: 'Facial mood and intensity', vi: 'Tâm trạng và cường độ nụ cười' } },
  { id: 'tattoo', en: 'Tattoo Art', vi: 'Hình xăm', icon: '🎨', desc: { en: 'Presence of skin art', vi: 'Sự xuất hiện của các hình xăm' } },
  { id: 'mole', en: 'Moles/Freckles', vi: 'Nốt ruồi', icon: '⚫', desc: { en: 'Face marks and moles', vi: 'Các nốt ruồi và tàn nhang' } },
];

const STYLE_OPTIONS = [
  { id: 'Detailed Ink & Wash', label: 'Detailed Ink & Wash / Thủy mặc chi tiết' },
  { id: 'Krüger\'s Painterly', label: 'Sebastian Krüger / Phong cách Krüger' },
  { id: 'Mort Drucker', label: 'Mort Drucker (MAD) / Nét vẽ Mort Drucker' },
  { id: 'Al Hirschfeld', label: 'Al Hirschfeld / Nét tối giản Hirschfeld' },
  { id: 'Jan Op De Beeck', label: 'Jan Op De Beeck / Phong cách Op De Beeck' },
  { id: 'Jason Seiler', label: 'Jason Seiler / Sơn dầu KTS Seiler' },
  { id: 'Hermann Mejia', label: 'Hermann Mejia / Biếm họa Hermann Mejia' },
  { id: 'Tom Richmond', label: 'Tom Richmond / Nét vẽ Tom Richmond' },
  { id: 'Street Fair Color', label: 'Street Fair Color / Lễ hội đường phố' },
  { id: 'Simple Cartoon', label: 'Simple Cartoon / Hoạt hình đơn giản' },
  { id: 'Line Art', label: 'Line Art / Nghệ thuật nét' }
];

const ASPECT_RATIOS = [
  { label: 'Tự do', value: undefined },
  { label: '1:1', value: 1 },
  { label: '4:3', value: 4 / 3 },
  { label: '3:4', value: 3 / 4 },
  { label: '16:9', value: 16 / 9 },
  { label: '9:16', value: 9 / 16 }
];

const LanguageContext = createContext({
  language: 'vi' as Language,
  translate: (key: string) => key,
});

const ComparisonSlider = ({ original, generated }: { original: string, generated: string }) => {
  const [sliderPos, setSliderPos] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const { translate } = useContext(LanguageContext);

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width === 0) return;
    const x = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const position = ((x - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(0, Math.min(100, position)));
  };

  return (
    <div 
      ref={containerRef}
      className="relative w-full aspect-square rounded-[32px] overflow-hidden cursor-ew-resize select-none border-8 border-[#12141a] shadow-2xl ring-1 ring-white/10 group"
      onMouseMove={handleMove}
      onTouchMove={handleMove}
    >
      <img src={original} className="absolute inset-0 w-full h-full object-cover" alt="Original" />
      <div 
        className="absolute inset-0 w-full h-full overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
      >
        <img src={generated} className="w-full h-full object-cover" alt="Generated" />
      </div>
      <div 
        className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)] z-10"
        style={{ left: `${sliderPos}%` }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg border-4 border-blue-600">
          <span className="text-blue-600 text-sm font-black">↔</span>
        </div>
      </div>
      <div className="absolute bottom-4 left-4 z-10 bg-black/50 backdrop-blur px-3 py-1 rounded-lg text-sm font-bold uppercase tracking-widest text-white">
        {translate('caricature')}
      </div>
      <div className="absolute bottom-4 right-4 z-10 bg-black/50 backdrop-blur px-3 py-1 rounded-lg text-sm font-bold uppercase tracking-widest text-white">
        {translate('original')}
      </div>
    </div>
  );
};

const ImageCropperModal = ({ image, onSave, onCancel }: { image: string, onSave: (cropped: string) => void, onCancel: () => void }) => {
  const { translate } = useContext(LanguageContext);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [selectedAspect, setSelectedAspect] = useState<number | undefined>(undefined);
  const [imageAspect, setImageAspect] = useState<number | undefined>(undefined);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = image;
    img.onload = () => {
      const ratio = img.width / img.height;
      setImageAspect(ratio);
      setSelectedAspect(ratio); // Use image aspect by default for 100% select
    };
  }, [image]);

  const onCropComplete = useCallback((_: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels);
  }, []);

  const handleSave = async () => {
    if (!croppedAreaPixels) return;
    try {
      const cropped = await getCroppedAndFilteredImg(image, croppedAreaPixels, 0, 100, 100, 100, 0);
      onSave(cropped.previewUrl);
    } catch (e) { console.error(e); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm">
      <div className="bg-[#1e2229] text-white w-full max-w-4xl rounded-3xl overflow-hidden flex flex-col h-[85vh] shadow-2xl border border-gray-700">
        <div className="relative flex-1 bg-black">
          <Cropper 
            key={image}
            image={image} 
            crop={crop} 
            zoom={zoom} 
            aspect={selectedAspect}
            initialCroppedAreaPercentages={{ x: 0, y: 0, width: 100, height: 100 }}
            onCropChange={setCrop} 
            onCropComplete={onCropComplete} 
            onZoomChange={setZoom} 
            classes={{ cropAreaClassName: 'free-crop-grips' }}
            minZoom={0.5}
            maxZoom={5}
            objectFit="contain"
            showGrid={true}
          />
        </div>
        <div className="p-6 border-t border-gray-700 flex flex-col gap-6">
          <div className="flex flex-col gap-3">
             <span className="label-inter text-white text-center">Tùy chỉnh hình dạng</span>
             <div className="flex flex-wrap items-center justify-center gap-2">
               {ASPECT_RATIOS.map((ar) => (
                 <button
                   key={ar.label}
                   onClick={() => setSelectedAspect(ar.value)}
                   className={`px-6 py-2 rounded-xl label-inter !mb-0 !text-white transition-all border ${selectedAspect === ar.value ? 'bg-blue-600 border-blue-600 shadow-lg shadow-blue-900' : 'bg-[#12141a] border-gray-700'}`}
                 >
                   {ar.label}
                 </button>
               ))}
             </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col">
               <span className="label-inter text-white">Kéo các grip để chỉnh hình dạng</span>
               <span className="label-inter text-white !mb-0">Sử dụng con lăn chuột để zoom ảnh</span>
            </div>
            <div className="flex gap-3">
              <button onClick={onCancel} className="px-8 py-2.5 bg-gray-700 text-white rounded-xl font-bold transition hover:bg-gray-600 label-inter !text-white !mb-0 !text-sm">{translate('cancel')}</button>
              <button onClick={handleSave} className="px-8 py-2.5 bg-blue-600 text-white rounded-xl font-bold transition hover:bg-blue-700 shadow-lg shadow-blue-900 label-inter !text-white !mb-0 !text-sm">{translate('saveCrop')}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const App = () => {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('caricature_lang');
    return (saved === 'en' || saved === 'vi') ? saved as Language : 'vi';
  });
  const translate = (key: string) => t[key]?.[language] || key;

  useEffect(() => {
    localStorage.setItem('caricature_lang', language);
  }, [language]);

  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem('sidebarWidth');
    const val = saved ? Number(saved) : 288;
    return isNaN(val) ? 288 : val;
  });
  const [isResizing, setIsResizing] = useState(false);
  const [topResultHeight, setTopResultHeight] = useState(() => {
    const saved = localStorage.getItem('topResultHeight');
    const val = saved ? Number(saved) : 450;
    return isNaN(val) ? 450 : val;
  });
  const [isResizingVertical, setIsResizingVertical] = useState(false);
  const [topBarHeight, setTopBarHeight] = useState(() => {
    const saved = localStorage.getItem('topBarHeight');
    const val = saved ? Number(saved) : 240;
    return isNaN(val) ? 240 : val;
  }); 
  const [isResizingTop, setIsResizingTop] = useState(false);

  // Persistence to localstorage
  useEffect(() => {
    try { localStorage.setItem('sidebarWidth', sidebarWidth.toString()); } catch(e){}
  }, [sidebarWidth]);

  useEffect(() => {
    try { localStorage.setItem('topResultHeight', topResultHeight.toString()); } catch(e){}
  }, [topResultHeight]);

  useEffect(() => {
    try { localStorage.setItem('topBarHeight', topBarHeight.toString()); } catch(e){}
  }, [topBarHeight]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isResizing) {
        const newWidth = Math.max(200, Math.min(600, e.clientX));
        setSidebarWidth(newWidth);
      }
      if (isResizingVertical) {
        // Vertical resizing logic for Results area
        const container = document.getElementById('results-container');
        if (container) {
          const rect = container.getBoundingClientRect();
          const newHeight = Math.max(200, Math.min(rect.height - 200, e.clientY - rect.top - 20));
          setTopResultHeight(newHeight);
        }
      }
      if (isResizingTop) {
        // Vertical resizing logic for Top Tuning Bar (below header)
        const header = document.querySelector('header');
        if (header) {
           const rect = header.getBoundingClientRect();
           const newHeight = Math.max(120, Math.min(600, e.clientY - rect.bottom));
           setTopBarHeight(newHeight);
        }
      }
    };
    
    const stopResizing = () => {
      setIsResizing(false);
      setIsResizingVertical(false);
      setIsResizingTop(false);
    };

    if (isResizing || isResizingVertical || isResizingTop) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', stopResizing);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [isResizing, isResizingVertical, isResizingTop]);

  const [image, setImage] = useState<string | null>(null);
  const [base64, setBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('');
  
  const [style, setStyle] = useState('Detailed Ink & Wash');
  const [influence, setInfluence] = useState(0);
  const [isManualFacial, setIsManualFacial] = useState(false);
  const [orderedParts, setOrderedParts] = useState(() => {
    const saved = localStorage.getItem('orderedParts');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Basic validation: ensure it's an array 
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) { console.error("Error loading orderedParts", e); }
    }
    return FACE_PARTS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('orderedParts', JSON.stringify(orderedParts));
    } catch(e){}
  }, [orderedParts]);

  const [featureWeights, setFeatureWeights] = useState<Record<string, number>>(
    FACE_PARTS.reduce((acc, part) => ({ ...acc, [part.id]: 0 }), {})
  );
  const [baselineWeights, setBaselineWeights] = useState<Record<string, number>>(
    FACE_PARTS.reduce((acc, part) => ({ ...acc, [part.id]: 0 }), {})
  );
  const [featureIllustrations, setFeatureIllustrations] = useState<Record<string, string | null>>(
    FACE_PARTS.reduce((acc, part) => ({ ...acc, [part.id]: null }), {})
  );
  const [detecting, setDetecting] = useState(false);
  const [highlightedParts, setHighlightedParts] = useState<Set<string>>(new Set());
  const [userModifiedParts, setUserModifiedParts] = useState<Set<string>>(new Set());

  const [bgImage, setBgImage] = useState<string | null>(null);
  const [bgPromptText, setBgPromptText] = useState('');
  const [bgLinkText, setBgLinkText] = useState('');
  const [portraitLinkText, setPortraitLinkText] = useState('');
  const [bgLoading, setBgLoading] = useState(false);
  const [portraitLoading, setPortraitLoading] = useState(false);

  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [blur, setBlur] = useState(0);
  
  const [showAddPart, setShowAddPart] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [newPart, setNewPart] = useState({ name: '', desc: '' });
  const [movingPartId, setMovingPartId] = useState<string | null>(null);

  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [isCroppingInput, setIsCroppingInput] = useState(false);
  const [tempCropImage, setTempCropImage] = useState<string | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  const [userRequest, setUserRequest] = useState('');
  const [isUserRequestExpanded, setIsUserRequestExpanded] = useState(false);
  const [tempUserRequest, setTempUserRequest] = useState('');
  
  const VI_PART_INSTRUCTIONS: Record<string, (intensity: number) => string> = {
    head: (i) => i > 70 ? "Biến dạng mạnh hình dáng đầu và xương hàm" : "Phóng đại hình dáng đầu",
    hair: (i) => i > 50 ? "Tạo kiểu tóc độc lạ, tăng độ phồng cao" : "Chỉnh sửa kiểu tóc",
    forehead: (i) => i > 60 ? "Trán cực kỳ cao và rộng" : "Nhấn mạnh vùng trán",
    eyes: (i) => i > 70 ? "Mắt lồi to cực đại, nhìn trợn trừng" : "Phóng to đôi mắt",
    eyebrows: (i) => i > 50 ? "Lông mày dày đặc và vểnh cao" : "Nhấn rõ lông mày",
    nose: (i) => i > 60 ? "Mũi dài và to quá khổ, đầu mũi tròn" : "Phóng đại mũi",
    mouth: (i) => i > 70 ? "Miệng há rộng ngoác, kéo dài sang hai bên" : "Mở rộng khuôn miệng",
    lips: (i) => i > 60 ? "Môi dày mọng, trề ra phía trước" : "Làm môi dày hơn",
    chin: (i) => i > 60 ? "Cằm dài nhọn hoặc cực kỳ nặng nề" : "Làm rõ khối cằm",
    cheeks: (i) => i > 50 ? "Gò má cao, phúng phính hoặc xệ xuống" : "Nhấn mạnh vùng má",
    ears: (i) => i > 60 ? "Tai to quá khổ, vểnh ra ngoài" : "Phóng đôi đôi tai",
    moustache: (i) => i > 50 ? "Ria mép dày và nổi bật" : "Thêm ria mép",
    sideburns: (i) => i > 50 ? "Râu quai nón dày đặc bao quanh hàm" : "Thêm râu quai nón",
    goatee: (i) => i > 50 ? "Râu cằm dài và nhọn" : "Thêm râu cằm",
    neck: (i) => i > 60 ? "Cổ dài ngoẵng hoặc cực kỳ to" : "Kéo dài cổ",
    shoulders: (i) => i > 50 ? "Vai rộng quá khổ, dáng vẻ cường điệu" : "Chỉnh dáng vai",
    glasses: (i) => i > 50 ? "Mắt kính cực to, gọng dày nổi bật" : "Thêm/Phóng đại mắt kính",
    wrinkles: (i) => i > 70 ? "Vết nhăn sâu hoắm, da dẻ già nua" : "Tăng nếp nhăn",
    smile: (i) => i > 60 ? "Nụ cười rộng ngoác tới tận mang tai" : "Tăng cường nụ cười",
    tattoo: (i) => i > 40 ? "Hình xăm lớn ở mặt hoặc cổ" : "Thêm hình xăm nhỏ",
    mole: (i) => i > 50 ? "Nốt ruồi hoặc tàn nhang đậm nét" : "Nhấn mạnh nốt ruồi",
  };

  const updatePromptFromWeights = useCallback((weights: Record<string, number>, baselines: Record<string, number>) => {
    setUserRequest(current => {
      // Extract manual parts (lines that don't match any system instructions)
      const lines = current.split('\n').map(l => l.trim()).filter(l => l !== '');
      const manualLines = lines.filter(line => {
        return !Object.entries(VI_PART_INSTRUCTIONS).some(([id]) => {
          const part = FACE_PARTS.find(p => p.id === id);
          if (!part) return false;
          // Check if line starts with the part name in Vietnamese
          return line.startsWith(`${part.vi}: `);
        });
      });

      // Generate system lines only for weights that deviate from baseline
      const systemLines = Object.entries(weights)
        .map(([id, val]) => {
          const baseline = baselines[id] !== undefined ? baselines[id] : 0;
          
          if (val === baseline) return null; // No change = no prompt line
          
          const part = FACE_PARTS.find(p => p.id === id);
          const instructionFn = VI_PART_INSTRUCTIONS[id];
          
          if (part && instructionFn) {
            // Determine direction
            if (val > baseline) {
                return `${part.vi}: ${instructionFn(val)}`;
            } else {
                // For reductions, we provide a simpler instruction
                return `${part.vi}: Thu nhỏ hoặc giảm bớt (${val}%)`;
            }
          }
          if (part) {
             return `${part.vi}: Chỉnh sửa (${val}%)`;
          }
          return null;
        })
        .filter(l => l !== null) as string[];

      // Combine: Manual lines first, then system lines
      const combined = [...manualLines, ...systemLines].join('\n');
      return combined;
    });
  }, []);
  const [history, setHistory] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('caricature_history');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const illustInputs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    try {
      localStorage.setItem('caricature_history', JSON.stringify(history));
    } catch (e) {
      console.warn("Storage full, could not save history", e);
      // Optional: keep it as it is, or trim it even further
    }
  }, [history]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const res = reader.result as string;
        if (res && res.includes(',')) {
          setTempCropImage(res);
          setIsCroppingInput(true);
        } else {
          alert(language === 'vi' ? "Ảnh không hợp lệ." : "Invalid image.");
        }
      };
      reader.onerror = () => {
        alert(language === 'vi' ? "Không thể đọc file." : "Could not read file.");
      };
      reader.readAsDataURL(file);
      e.target.value = ''; // Allow re-uploading same file
    }
  };

  const handleSmartDetect = async () => {
    if (!base64 || !mimeType) return;
    setDetecting(true);
    setHighlightedParts(new Set());
    try {
      const partIds = orderedParts.map(p => p.id);
      const suggestedWeights = await detectFacialFeatures(base64, mimeType, partIds);
      
      setIsManualFacial(true);
      const nextWeights = { ...featureWeights };
      const nextBaselines = { ...baselineWeights };
      const newHighlights = new Set<string>();
      
      Object.entries(suggestedWeights).forEach(([id, weight]) => {
        if (partIds.includes(id)) {
          const w = Math.min(100, Math.max(0, weight));
          nextWeights[id] = w;
          nextBaselines[id] = w; // Establish baseline from detection
          // We highlight things that are notable (e.g. far from 50)
          if (Math.abs(w - 50) > 15) newHighlights.add(id);
        }
      });

      setFeatureWeights(nextWeights);
      setBaselineWeights(nextBaselines);
      setInfluence(0); // Set influence to 0 so "no adjustment" means "no anatomical change"
      updatePromptFromWeights(nextWeights, nextBaselines);
      setHighlightedParts(newHighlights);
      return { nextWeights, nextBaselines };
    } catch (e: any) {
      alert("AI không thể phân tích đặc điểm khuôn mặt. Vui lòng thử lại.");
    } finally {
      setDetecting(false);
    }
  };

  const handleAddPart = () => {
    if (!newPart.name.trim()) return;
    const id = newPart.name.toLowerCase().replace(/\s+/g, '_');
    const part = {
      id,
      en: newPart.name,
      vi: newPart.name,
      icon: '➕',
      desc: { en: newPart.desc || 'Custom component', vi: newPart.desc || 'Thành phần tùy chỉnh' }
    };
    setOrderedParts(prev => [...prev, part]);
    setFeatureWeights(prev => ({ ...prev, [id]: 0 }));
    setFeatureIllustrations(prev => ({ ...prev, [id]: null }));
    setNewPart({ name: '', desc: '' });
    setShowAddPart(false);
  };

  const handleMovePart = (sourceId: string, targetId: string, side: 'before' | 'after') => {
    setOrderedParts(prev => {
      const list = [...prev];
      const sourceIndex = list.findIndex(p => p.id === sourceId);
      const targetIndex = list.findIndex(p => p.id === targetId);
      
      if (sourceIndex === -1 || targetIndex === -1) return prev;
      
      const movedItem = list[sourceIndex];
      list.splice(sourceIndex, 1);
      
      // Re-calculate target index after removal if necessary
      const newTargetIndex = list.findIndex(p => p.id === targetId);
      const insertIndex = side === 'before' ? newTargetIndex : newTargetIndex + 1;
      
      list.splice(insertIndex, 0, movedItem);
      return list;
    });
    setMovingPartId(null);
  };

  useEffect(() => {
    // Migration for beard split
    setOrderedParts(prev => {
      const ids = prev.map(p => p.id);
      if (ids.includes('beard') || !ids.includes('moustache')) {
        // Force fresh update for beard IDs
        return FACE_PARTS.map(fp => {
          const existing = prev.find(p => p.id === fp.id);
          return existing ? { ...existing, ...fp } : fp;
        });
      }
      return prev;
    });

    const handleError = (e: ErrorEvent) => {
      console.error("Caught app error:", e.error);
    };
    const handleRejection = (e: PromiseRejectionEvent) => {
      console.error("Caught unhandled rejection:", e.reason);
      if (e.reason && e.reason.message) {
         if (e.reason.message.includes('QuotaExceededError')) {
           alert("Bộ nhớ trình duyệt đã đầy. Vui lòng xóa bớt lịch sử hoặc dữ liệu khác.");
         }
      }
    };
    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);
    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  const handleIllustUpload = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setFeatureIllustrations(prev => ({ ...prev, [id]: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const urlToBase64 = async (url: string): Promise<string> => {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleLoadPortraitLink = async () => {
    if (!portraitLinkText.trim()) return;
    setPortraitLoading(true);
    try {
      const dataUrl = await urlToBase64(portraitLinkText);
      setTempCropImage(dataUrl);
      setIsCroppingInput(true);
    } catch (e: any) {
      alert("Không thể tải ảnh. Vui lòng kiểm tra lại URL.");
    } finally {
      setPortraitLoading(false);
    }
  };

  const handleGenerateBg = async () => {
    if (!bgPromptText.trim()) return;
    setBgLoading(true);
    try {
      const base64Data = await generateRealisticImage(bgPromptText);
      setBgImage(`data:image/png;base64,${base64Data}`);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBgLoading(false);
    }
  };

  const handleLoadBgLink = async () => {
    if (!bgLinkText.trim()) return;
    setBgLoading(true);
    try {
      const dataUrl = await urlToBase64(bgLinkText);
      setBgImage(dataUrl);
    } catch (e: any) {
      alert("Không thể tải hình nền. Vui lòng kiểm tra lại URL.");
    } finally {
      setBgLoading(false);
    }
  };

   const handleGenerate = async (overriddenWeights?: Record<string, number>, overriddenBaselines?: Record<string, number>) => {
     if (!base64) return;
     setLoading(true);
     try {
       const featuresPrompt: string[] = [];
       const illustrations: { [key: string]: string } = {};
 
       const weightsToUse = overriddenWeights || featureWeights;
       const baselinesToUse = overriddenBaselines || baselineWeights;
 
       Object.entries(weightsToUse).forEach(([id, weight]) => {
         const part = orderedParts.find(p => p.id === id);
         if (part) {
           const w = weight as number;
           const baseline = baselinesToUse[id] !== undefined ? baselinesToUse[id] : 0;
           
           // ONLY add to prompt if it differs from baseline
           if (w !== baseline) {
             const intensity = w;
             let description = part.en;
             let action = "Exaggerate";
             
             const i = intensity;
             const instructions: Record<string, { desc: string, action: string }> = {
               head: { desc: "overall head shape and jawline structure", action: i > 70 ? "Radically deform" : "Exaggerate" },
               hair: { desc: "scalp hair volume, height, and stylistic flair", action: i > 50 ? "Wildly stylize" : "Enhance" },
               forehead: { desc: "forehead height and prominence", action: i > 60 ? "Extremely enlarge" : "Emphasize" },
               eyes: { desc: "eye size, bulging, and gaze intensity", action: i > 70 ? "Gigantically expand" : "Magnify" },
               eyebrows: { desc: "eyebrow thickness, arching, and expressive height", action: i > 50 ? "Thicken and dramatically arch" : "Define" },
               nose: { desc: "nose length, bridge height, and tip bulbousness", action: i > 60 ? "Comically enlarge" : "Exaggerate" },
               mouth: { desc: "overall mouth width and jaw opening", action: i > 70 ? "Widely stretch" : "Expand" },
               lips: { desc: "lip fullness and protrusion (pout)", action: i > 60 ? "Extremely plump" : "Exaggerate" },
               chin: { desc: "chin length, pointiness, and lower jaw weight", action: i > 60 ? "Elongate and expand" : "Pronounce" },
               cheeks: { desc: "cheekbone height and jowl fullness", action: i > 50 ? "Puff up and exaggerate" : "Enhance" },
               ears: { desc: "ear size and degree of outward projection (flapping)", action: i > 60 ? "Gigantically enlarge" : "Enlarge" },
               moustache: { desc: "moustache density and length", action: i > baseline ? "Include a thick, prominent" : "Reduce" },
               sideburns: { desc: "sideburns and jawline beard", action: i > baseline ? "Apply full, dense" : "Style" },
               goatee: { desc: "chin goatee length and character", action: i > baseline ? "Add a distinct, sharp" : "Style" },
               neck: { desc: "neck length and thickness", action: i > 60 ? "Elongate dramatically" : "Stretch" },
               shoulders: { desc: "shoulder width and posture", action: i > 50 ? "Broaden and exaggerate" : "Modify" },
               glasses: { desc: "eyeglasses frame thickness and lens exaggeration", action: i > 50 ? "Add massive oversized" : "Add/Exaggerate" },
               wrinkles: { desc: "deep facial lines and aged skin textures", action: i > 70 ? "Extremely accentuate" : "Deepen" },
               smile: { desc: "smile width and facial expression intensity", action: i > 60 ? "Wildly broaden" : "Enhance" },
               tattoo: { desc: "facial or neck ink/tattoos", action: i > 40 ? "Prominently display" : "Add subtle" },
               mole: { desc: "facial moles, freckles, or marks", action: i > 50 ? "Exaggerate" : "Accentuate" },
             };
 
             if (instructions[id]) {
               description = instructions[id].desc;
               action = i > baseline ? instructions[id].action : "Subtly reduce";
             }
             
             const isCustom = !Object.keys(instructions).includes(id);
             if (isCustom) {
               action = i > baseline ? "Incorporate and emphasize" : "Minimize";
             }
             
             featuresPrompt.push(`${action} ${description} with ${intensity}% intensity (Relative to baseline of ${baseline}%)`);
           }
 
           if (featureIllustrations[id]) {
             illustrations[id] = featureIllustrations[id]!.split(',')[1];
           }
         }
       });

      const stylizedBase64 = await generateCaricature(
        base64, 
        mimeType, 
        style, 
        isManualFacial ? 0 : influence, 
        featuresPrompt, 
        'color', 
        undefined,
        bgImage || undefined,
        illustrations,
        userRequest
      );
      
      const cropArea: Area = { x: 0, y: 0, width: 1024, height: 1024 }; 
      const filtered = await getCroppedAndFilteredImg(`data:image/png;base64,${stylizedBase64}`, cropArea, 0, brightness, contrast, saturation, blur);
      setResult(filtered.previewUrl);
      setIsComparing(false);

      // Add to history
      const historyItem = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        result: filtered.previewUrl,
        settings: {
          style,
          influence,
          isManualFacial,
          orderedParts: [...orderedParts],
          featureWeights: { ...featureWeights },
          baselineWeights: { ...baselineWeights },
          featureIllustrations: { ...featureIllustrations },
          userRequest,
          brightness,
          contrast,
          saturation,
          blur
        }
      };
      setHistory(prev => [historyItem, ...prev].slice(0, 20));
    } catch (e: any) { alert(e?.message || "Đã xảy ra lỗi trong quá trình tạo ảnh."); } finally { setLoading(false); }
  };

  const applyHistory = (item: any) => {
    if (!item || !item.settings) return;
    const s = item.settings;
    if (s.style) setStyle(s.style);
    if (s.influence !== undefined) setInfluence(s.influence);
    if (s.isManualFacial !== undefined) setIsManualFacial(s.isManualFacial);
    if (Array.isArray(s.orderedParts)) setOrderedParts(s.orderedParts);
    if (s.featureWeights) setFeatureWeights(s.featureWeights);
    if (s.baselineWeights) setBaselineWeights(s.baselineWeights);
    if (s.featureIllustrations) setFeatureIllustrations(s.featureIllustrations);
    if (s.brightness !== undefined) setBrightness(s.brightness);
    if (s.contrast !== undefined) setContrast(s.contrast);
    if (s.saturation !== undefined) setSaturation(s.saturation);
    if (s.blur !== undefined) setBlur(s.blur);
    if (s.userRequest !== undefined) setUserRequest(s.userRequest);
    alert(language === 'vi' ? "Đã áp dụng các cài đặt cũ!" : "Previous settings applied!");
  };

  const handleUseAsSource = () => {
    if (result && result.includes(',')) {
      setImage(result);
      const splitArr = result.split(',');
      if (splitArr.length > 1) {
        setBase64(splitArr[1]);
        setMimeType('image/png');
        setResult(null);
        setIsComparing(false);
      }
    }
  };

  const handleReset = () => {
    setImage(null); setBase64(null); setResult(null); setBgImage(null);
    setBgPromptText(''); setBgLinkText(''); setPortraitLinkText('');
    setFeatureWeights(FACE_PARTS.reduce((acc, part) => ({ ...acc, [part.id]: 0 }), {}));
    setBaselineWeights(FACE_PARTS.reduce((acc, part) => ({ ...acc, [part.id]: 0 }), {}));
    updatePromptFromWeights({}, {});
    setFeatureIllustrations(FACE_PARTS.reduce((acc, part) => ({ ...acc, [part.id]: null }), {}));
    setOrderedParts(FACE_PARTS);
    setHighlightedParts(new Set());
    setUserModifiedParts(new Set());
    setInfluence(0); setIsManualFacial(false);
    setBrightness(100); setContrast(100); setSaturation(100); setBlur(0);
    setIsComparing(false);
    setIsCropping(false);
    setIsCroppingInput(false);
    setTempCropImage(null);
    setLoading(false);
    setDetecting(false);
    if (fileInput.current) fileInput.current.value = '';
    if (cameraInput.current) cameraInput.current.value = '';
    if (importInput.current) importInput.current.value = '';
  };

  const handleExport = () => {
    const data = {
      version: '1.0',
      app: 'AI-CARICATURE',
      timestamp: new Date().toISOString(),
      state: {
        language,
        style,
        influence,
        isManualFacial,
        orderedParts,
        featureWeights,
        baselineWeights,
        featureIllustrations,
        image,
        bgImage,
        bgPromptText,
        bgLinkText,
        portraitLinkText,
        brightness,
        contrast,
        saturation,
        blur,
        userRequest,
        result
      }
    };
    
    const now = new Date();
    const dateStr = `${now.getDate().toString().padStart(2, '0')}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getFullYear()}`;
    const timeStr = `${now.getHours()}h${now.getMinutes().toString().padStart(2, '0')}`;
    const filename = `AI-CARICATURE_${dateStr}_lúc_${timeStr}.json`;
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const resultStr = event.target?.result;
        if (!resultStr) return;
        const data = JSON.parse(resultStr as string);
        if (data && data.app === 'AI-CARICATURE') {
          const s = data.state;
          if (!s) return;
          if (s.language) setLanguage(s.language);
          if (s.style) setStyle(s.style);
          if (s.influence !== undefined) setInfluence(s.influence);
          if (s.isManualFacial !== undefined) setIsManualFacial(s.isManualFacial);
          if (s.orderedParts) setOrderedParts(s.orderedParts);
          if (s.featureWeights) setFeatureWeights(s.featureWeights);
          if (s.baselineWeights) setBaselineWeights(s.baselineWeights);
          if (s.featureIllustrations) setFeatureIllustrations(s.featureIllustrations);
          if (s.image) {
             setImage(s.image);
             setBase64(s.image.split(',')[1] || null);
             setMimeType('image/png');
          }
          if (s.bgImage) setBgImage(s.bgImage);
          if (s.bgPromptText) setBgPromptText(s.bgPromptText);
          if (s.bgLinkText) setBgLinkText(s.bgLinkText);
          if (s.portraitLinkText) setPortraitLinkText(s.portraitLinkText);
          if (s.brightness !== undefined) setBrightness(s.brightness);
          if (s.contrast !== undefined) setContrast(s.contrast);
          if (s.saturation !== undefined) setSaturation(s.saturation);
          if (s.blur !== undefined) setBlur(s.blur);
          if (s.userRequest) setUserRequest(s.userRequest);
          if (s.result) setResult(s.result);
          
          alert(language === 'vi' ? "Dữ liệu đã được nhập thành công!" : "Data imported successfully!");
        } else {
          alert(language === 'vi' ? "File không hợp lệ." : "Invalid file.");
        }
      } catch (err) {
        alert(language === 'vi' ? "Lỗi khi đọc file." : "Error reading file.");
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <LanguageContext.Provider value={{ language, translate }}>
      <div className="min-h-screen bg-[#0f1115] text-white flex flex-col">
        {isCropping && result && (
          <ImageCropperModal image={result} onSave={(cropped) => { setResult(cropped); setIsCropping(false); }} onCancel={() => setIsCropping(false)} />
        )}

        {isCroppingInput && tempCropImage && (
          <ImageCropperModal 
            image={tempCropImage} 
            onSave={(cropped) => { 
              setImage(cropped); 
              setBase64(cropped.split(',')[1]);
              setMimeType('image/png');
              setResult(null); 
              setIsComparing(false);
              setIsCroppingInput(false); 
              setTempCropImage(null);
            }} 
            onCancel={() => {
              setIsCroppingInput(false);
              setTempCropImage(null);
            }} 
          />
        )}

        {/* Header Section */}
        <header className="bg-[#1a1d23] border-b border-gray-800 py-6 px-10 shadow-sm flex flex-col items-center gap-4">
          <h1 className="text-6xl architect-font text-white tracking-tighter leading-none select-none text-center">
            {translate('appTitle')}
          </h1>
          <p className="text-base font-bold text-gray-500 uppercase tracking-[0.3em] select-none text-center -mt-2">
            BẢN QUYỀN HỢP NGHIỆP - KTS LHSON
          </p>
          <div className="flex items-center gap-4">
            <input type="file" ref={importInput} className="hidden" onChange={handleImport} accept=".json" />
            <div className="flex bg-[#12141a] p-1 rounded-xl text-sm font-bold border border-gray-700">
              <button 
                onClick={() => importInput.current?.click()} 
                title={translate('importProject')}
                className="px-4 py-2 rounded-lg transition-all text-white hover:bg-white/10 flex items-center justify-center"
              >
                <span className="text-xl">⬆️</span>
              </button>
              <button 
                onClick={handleExport} 
                title={translate('exportProject')}
                className="px-4 py-2 rounded-lg transition-all text-white hover:bg-white/10 flex items-center justify-center"
              >
                <span className="text-xl">⬇️</span>
              </button>
            </div>
            <div className="flex bg-[#12141a] p-1 rounded-xl text-sm font-bold border border-gray-700">
              <button onClick={() => setLanguage('en')} className={`px-4 py-2 rounded-lg transition-all ${language === 'en' ? 'bg-blue-600 text-white shadow-sm' : 'text-white'}`}>EN</button>
              <button onClick={() => setLanguage('vi')} className={`px-4 py-2 rounded-lg transition-all ${language === 'vi' ? 'bg-blue-600 text-white shadow-sm' : 'text-white'}`}>VI</button>
            </div>
          </div>
        </header>

        {/* Top Facial Tuning Bar */}
        <div 
          className="bg-[#1e2229] z-20 shadow-sm transition-none flex flex-col relative flex-shrink-0"
          style={{ height: `${topBarHeight}px` }}
        >
          <div className="flex-1 px-6 py-4 overflow-y-auto custom-scrollbar">
             <div className="max-w-full mx-auto flex flex-col md:flex-row gap-8 pb-2">
                <div className="flex flex-col gap-3 min-w-[240px] flex-shrink-0 pt-1">
                   <label className="label-inter text-white text-sm font-bold opacity-90">{translate('unlockFacial')}</label>
                   <div className="flex items-start gap-4">
                      {/* Toggle Column */}
                      <div className="pt-2">
                        <button 
                          onClick={() => {
                            const next = !isManualFacial;
                            setIsManualFacial(next);
                            if (next && base64) {
                              handleSmartDetect().then((result) => {
                                if (result && result.nextWeights && result.nextBaselines) {
                                  handleGenerate(result.nextWeights, result.nextBaselines);
                                }
                              });
                            }
                          }}
                          className={`w-12 h-6 flex-shrink-0 rounded-full transition-all relative shadow-inner ${isManualFacial ? 'bg-blue-600' : 'bg-[#12141a]'}`}
                          title={translate('unlockFacial')}
                        >
                          <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-all shadow-md ${isManualFacial ? 'translate-x-6' : ''}`}></div>
                        </button>
                      </div>

                      {/* Buttons Column */}
                      <div className="flex-1 flex flex-col gap-3">
                        <button 
                          onClick={handleSmartDetect}
                          disabled={!image || detecting}
                          className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black uppercase tracking-widest rounded-xl shadow-lg transition-all active:scale-95 disabled:opacity-30 flex items-center justify-center gap-2"
                        >
                          {detecting ? '⌛' : '✨'} {translate('smartDetect')}
                        </button>

                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => {
                              setOrderedParts(FACE_PARTS);
                              setHighlightedParts(new Set());
                              setUserModifiedParts(new Set());
                              setFeatureWeights(FACE_PARTS.reduce((acc, part) => ({ ...acc, [part.id]: 0 }), {}));
                              setBaselineWeights(FACE_PARTS.reduce((acc, part) => ({ ...acc, [part.id]: 0 }), {}));
                              updatePromptFromWeights({}, {});
                            }}
                            className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 border border-gray-700"
                            title="Reset list"
                          >
                            🔄 {language === 'vi' ? 'CÀI LẠI' : 'RESET'}
                          </button>

                          <button 
                            onClick={() => setShowAddPart(true)}
                            disabled={!isManualFacial}
                            className="w-11 h-10 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-400 rounded-xl flex items-center justify-center shadow-lg transition-all active:scale-90 disabled:opacity-30 disabled:grayscale border border-indigo-500/30"
                            title={translate('addComponent')}
                          >
                            ➕
                          </button>
                        </div>
                      </div>
                   </div>
                </div>

                <div className="hidden md:block w-px bg-gray-800 self-stretch my-2 opacity-50"></div>
                <div className={`flex-1 transition-all ${!isManualFacial ? 'opacity-40 grayscale-sm' : ''}`}>
                    <motion.div 
                      layout
                      className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 pr-6 py-1 items-stretch"
                    >
                     {orderedParts.map(part => (
                       <motion.div 
                         key={part.id} 
                         layout
                         initial={{ opacity: 0, scale: 0.9 }}
                         animate={{ opacity: 1, scale: 1 }}
                         exit={{ opacity: 0, scale: 0.9 }}
                         transition={{ type: "spring", stiffness: 300, damping: 30 }}
                         className={`flex items-center gap-4 bg-[#12141a]/50 p-4 rounded-xl border transition-all hover:bg-[#1a1d23] relative min-h-[140px] h-full ${
                            userModifiedParts.has(part.id) && featureWeights[part.id] > 0 
                              ? 'border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.3)] scale-[1.02] bg-[#1a1a1a] z-10' 
                              : (highlightedParts.has(part.id) && featureWeights[part.id] > 0 
                                  ? 'border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)] scale-[1.02] bg-[#1a1a1a] z-10' 
                                  : 'border-gray-800/50 hover:border-blue-500')
                          }`}
                       >
                       <div className="flex flex-col items-center gap-1">
                         <div 
                           className={`flex flex-col items-center cursor-pointer transition-transform active:scale-90 p-1 rounded-lg ${featureIllustrations[part.id] ? 'bg-blue-600/20 ring-1 ring-blue-500' : ''}`}
                           onClick={() => illustInputs.current[part.id]?.click()}
                           title={translate('uploadIllust')}
                         >
                           <span className="text-2xl">{part.icon}</span>
                           {featureIllustrations[part.id] && <span className="text-[10px] text-blue-400 font-bold mt-0.5">OK</span>}
                         </div>
                         
                         {/* Reorder Dropdown Toggle */}
                         <div className="relative">
                            <button 
                              onClick={() => setMovingPartId(movingPartId === part.id ? null : part.id)}
                              className={`p-1 rounded-md transition-all ${movingPartId === part.id ? 'bg-blue-600 text-white' : 'hover:bg-gray-700 text-gray-500'}`}
                              title={translate('move')}
                            >
                              <span className="text-sm">↕️</span>
                            </button>
                            <AnimatePresence>
                              {movingPartId === part.id && (
                                <motion.div 
                                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 10, scale: 0.9 }}
                                  className="absolute top-full left-0 mt-2 w-[380px] bg-[#1a1d23] border border-gray-700 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-[60] overflow-hidden flex flex-col max-h-[400px]"
                                >
                                  <div className="p-3 border-b border-gray-700 bg-[#12141a] text-[10px] font-black uppercase text-indigo-400 tracking-widest flex justify-between items-center">
                                    <span>{translate('move')}: {language === 'vi' ? part.vi : part.en}</span>
                                    <button onClick={() => setMovingPartId(null)} className="hover:text-white transition-colors">✖</button>
                                  </div>
                                  <div className="overflow-y-auto custom-scrollbar flex-1 bg-[#1e2229]">
                                    {orderedParts.map((target, idx) => {
                                      if (target.id === part.id) return null;
                                      return (
                                        <div key={target.id} className="p-3 border-b border-gray-800/50 hover:bg-indigo-600/10 transition flex items-center justify-between gap-4 group">
                                          <div className="flex items-center gap-3 min-w-0 flex-1">
                                            <span className="text-xl opacity-60 group-hover:opacity-100 transition-opacity">{target.icon}</span>
                                            <span className="text-xs text-gray-300 group-hover:text-white font-bold">{language === 'vi' ? target.vi : target.en}</span>
                                          </div>
                                          <div className="flex gap-2 flex-shrink-0">
                                            <button 
                                              onClick={() => handleMovePart(part.id, target.id, 'before')} 
                                              className="px-2 py-1 bg-blue-600/20 hover:bg-blue-600 text-[10px] text-blue-400 hover:text-white rounded font-bold transition border border-transparent hover:border-blue-400"
                                            >
                                              {translate('before')}
                                            </button>
                                            <button 
                                              onClick={() => handleMovePart(part.id, target.id, 'after')} 
                                              className="px-2 py-1 bg-emerald-600/20 hover:bg-emerald-600 text-[10px] text-emerald-400 hover:text-white rounded font-bold transition border border-transparent hover:border-emerald-400"
                                            >
                                              {translate('after')}
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                         </div>
                       </div>

                        <div className="flex-1 flex flex-col gap-2 pointer-events-auto">
                         <div className="flex justify-between items-start px-1">
                            <div className="flex flex-col min-w-0 flex-1">
                               <span className={`label-inter text-white text-sm font-bold whitespace-normal leading-tight ${userModifiedParts.has(part.id) && featureWeights[part.id] > 0 ? 'text-yellow-400' : (highlightedParts.has(part.id) && featureWeights[part.id] > 0 ? 'text-emerald-400' : '')}`}>
                                 {language === 'vi' ? part.vi : part.en}
                                 {userModifiedParts.has(part.id) && featureWeights[part.id] > 0 ? (
                                   <span className="ml-2 inline-block px-1.5 py-0.5 bg-yellow-500/20 text-yellow-500 text-[8px] rounded border border-yellow-500/30 font-black animate-pulse shadow-[0_0_8px_rgba(234,179,8,0.2)]">
                                     {language === 'vi' ? 'ĐÃ ĐIỀU CHỈNH' : 'ADJUSTED'}
                                   </span>
                                 ) : (highlightedParts.has(part.id) && featureWeights[part.id] > 0) && (
                                   <span className="ml-2 inline-block px-1.5 py-0.5 bg-emerald-500/20 text-emerald-500 text-[8px] rounded border border-emerald-500/30 font-black animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.2)]">
                                     {language === 'vi' ? 'AI PHÁT HIỆN' : 'AI DETECTED'}
                                   </span>
                                 )}
                               </span>
                               <span className="text-[10px] text-gray-500 whitespace-normal mt-1 leading-relaxed" title={language === 'vi' ? part.desc.vi : part.desc.en}>
                                 {language === 'vi' ? part.desc.vi : part.desc.en}
                               </span>
                            </div>
                             <span className={`label-inter text-white text-sm font-bold flex-shrink-0 ml-2 ${userModifiedParts.has(part.id) && featureWeights[part.id] > 0 ? 'text-yellow-400' : (highlightedParts.has(part.id) && featureWeights[part.id] > 0 ? 'text-emerald-400' : 'text-blue-400')}`}>{featureWeights[part.id]}%</span>
                         </div>
                         <input 
                           type="range" min="0" max="100" step="5" 
                           value={featureWeights[part.id]} 
                           onInput={(e) => {
                             const val = Number((e.target as HTMLInputElement).value);
                             setIsManualFacial(true);
                             setFeatureWeights(prev => {
                               const next = {...prev, [part.id]: val};
                               updatePromptFromWeights(next, baselineWeights);
                               return next;
                             });
                             setUserModifiedParts(prev => {
                               const next = new Set(prev);
                               if (val > 0) next.add(part.id);
                               else next.delete(part.id);
                               return next;
                             });
                           }}
                           className="w-full h-1.5 bg-gray-700 rounded-full appearance-none cursor-pointer accent-blue-600"
                         />
                         <input type="file" className="hidden" ref={el => illustInputs.current[part.id] = el} onChange={(e) => handleIllustUpload(part.id, e)} accept="image/*" />
                       </div>
                     </motion.div>
                   ))}
                  </motion.div>
                </div>
             </div>
          </div>

          {/* Resizer Handle (Top Tuning Bar Vertical) */}
          <div 
            onMouseDown={() => setIsResizingTop(true)}
            className={`h-2 flex items-center justify-center cursor-ns-resize group/resizer-top relative z-30 flex-shrink-0 transition-all duration-150 ${isResizingTop ? 'bg-blue-600 shadow-[0_0_20px_rgba(37,99,235,0.4)]' : 'hover:bg-blue-500/20 bg-transparent border-b border-gray-800'}`}
          >
             <div className="absolute inset-x-0 -top-4 -bottom-4 cursor-ns-resize"></div>
             <div className={`w-32 h-1.5 rounded-full transition-all ${isResizingTop ? 'bg-white shadow-[0_0_10px_white]' : 'bg-gray-700 group-hover/resizer-top:bg-blue-400'}`}></div>
          </div>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden select-none">
          {/* Left Sidebar */}
          <aside 
            className="hidden lg:block bg-[#1a1d23] border-r border-gray-800 p-8 space-y-10 overflow-y-auto custom-scrollbar transition-none"
            style={{ width: `${sidebarWidth}px` }}
          >
            <section className="space-y-4">
              <label className="label-inter text-white">{translate('style')}</label>
              <select value={style} onChange={(e) => setStyle(e.target.value)} className="w-full p-4 border border-gray-700 rounded-2xl bg-[#12141a] text-sm font-bold text-white focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer">
                {STYLE_OPTIONS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </section>

            <section className={`space-y-4 transition-all ${isManualFacial ? 'opacity-80' : ''}`}>
               <div className="flex justify-between items-center">
                  <span className="label-inter text-white">{isManualFacial ? (language === 'vi' ? 'Độ biến dạng chung' : 'General Warp') : translate('exaggeration')}</span>
                  <span className="label-inter text-white !text-blue-400">{influence}%</span>
               </div>
               <input 
                 type="range" 
                 min="0" 
                 max="100" 
                 step="5" 
                 value={influence} 
                 disabled={isManualFacial}
                 onChange={(e) => setInfluence(Number(e.target.value))} 
                 className={`w-full h-2 rounded-full appearance-none transition-all ${isManualFacial ? 'bg-gray-800 cursor-not-allowed' : 'bg-gray-700 cursor-pointer'}`} 
               />
            </section>

            <section className="space-y-6 pt-6 border-t border-gray-800">
              <label className="label-inter text-white">{translate('postProcess')}</label>
              <div className="space-y-6">
                {[
                  { id: 'brightness', label: translate('brightness'), val: brightness, set: setBrightness, min: 0, max: 200 },
                  { id: 'contrast', label: translate('contrast'), val: contrast, set: setContrast, min: 0, max: 200 },
                  { id: 'saturation', label: translate('saturation'), val: saturation, set: setSaturation, min: 0, max: 200 },
                  { id: 'blur', label: translate('blur'), val: blur, set: setBlur, min: 0, max: 10 }
                ].map(filter => (
                  <div key={filter.id}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="label-inter text-white">{filter.label}</span>
                      <span className="label-inter text-white">{filter.val}{filter.id === 'blur' ? 'px' : '%'}</span>
                    </div>
                    <input type="range" min={filter.min} max={filter.max} value={filter.val} onChange={(e) => filter.set(Number(e.target.value))} className="w-full h-1 bg-gray-700 rounded-full appearance-none cursor-pointer" />
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-4 pt-6 border-t border-gray-800">
              <label className="label-inter text-white">{translate('userRequest')}</label>
              <textarea 
                value={userRequest} 
                readOnly
                onClick={() => {
                  setTempUserRequest(userRequest);
                  setIsUserRequestExpanded(true);
                }}
                placeholder={translate('userRequestPlaceholder')}
                className="w-full p-4 h-24 bg-[#12141a] border border-gray-800 rounded-2xl text-sm text-white focus:ring-2 focus:ring-blue-500 outline-none resize-none font-bold placeholder:text-gray-600 cursor-pointer hover:bg-[#1a1d23] transition-colors"
              />
            </section>

            <div className="pt-10 flex flex-col gap-4">
              <button onClick={handleGenerate} disabled={!image || loading} className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold uppercase tracking-widest transition disabled:opacity-50 shadow-xl shadow-blue-900 active:scale-95 text-base">
                {loading ? translate('processing') : (result ? translate('update') : translate('generate'))}
              </button>
              <button onClick={handleReset} className="w-full py-3 text-sm font-bold text-white uppercase tracking-widest hover:text-red-500 transition-colors">{translate('reset')}</button>
            </div>
          </aside>

          {/* Resizer Handle (Horizontal) */}
          <div 
            onMouseDown={() => setIsResizing(true)}
            className={`hidden lg:block w-2 cursor-ew-resize group/resizer relative z-30 flex-shrink-0 transition-all duration-150 ${isResizing ? 'bg-blue-600 shadow-[0_0_20px_rgba(37,99,235,0.4)]' : 'hover:bg-blue-500/20 bg-transparent'}`}
          >
             <div className="absolute inset-y-0 -left-6 -right-6 cursor-ew-resize"></div>
             <div className={`absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-1.5 h-12 rounded-full transition-all ${isResizing ? 'bg-white scale-y-110 shadow-[0_0_10px_white]' : 'bg-gray-700 group-hover/resizer:bg-blue-400'}`}></div>
          </div>

          {/* Mobile Aside fallback */}
          <div className="lg:hidden">
             <aside className="w-full bg-[#1a1d23] border-b border-gray-800 p-8 space-y-10 overflow-x-hidden">
                <section className="space-y-4">
                  <label className="block font-bold text-sm text-white tracking-widest uppercase">{translate('style')}</label>
                  <select value={style} onChange={(e) => setStyle(e.target.value)} className="w-full p-4 border border-gray-700 rounded-2xl bg-[#12141a] text-sm font-bold text-white focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer">
                    {STYLE_OPTIONS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </section>
                <section className="space-y-4">
                  <label className="block font-bold text-sm text-white tracking-widest uppercase">{translate('userRequest')}</label>
                  <textarea 
                    value={userRequest} 
                    readOnly
                    onClick={() => {
                      setTempUserRequest(userRequest);
                      setIsUserRequestExpanded(true);
                    }}
                    placeholder={translate('userRequestPlaceholder')}
                    className="w-full p-4 h-24 bg-[#12141a] border border-gray-700 rounded-2xl text-sm text-white focus:ring-2 focus:ring-blue-500 outline-none resize-none font-bold cursor-pointer"
                  />
                </section>
                <div className="flex flex-col gap-4">
                   <button onClick={handleGenerate} disabled={!image || loading} className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold uppercase tracking-widest transition disabled:opacity-50 shadow-xl shadow-blue-900 active:scale-95 text-base">
                     {loading ? translate('processing') : (result ? translate('update') : translate('generate'))}
                   </button>
                </div>
             </aside>
          </div>

          {/* Main Area */}
          <main className="flex-1 bg-[#0f1115] p-10 overflow-y-auto custom-scrollbar">
            <div className="max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-2 gap-12 items-stretch">
              
              {/* Column A: Input & BG Tools */}
              <div className="space-y-12">
                <div className="bg-[#1e2229] p-8 rounded-[40px] shadow-sm border border-gray-800 flex flex-col gap-6">
                  <div className="grid grid-cols-3 gap-3 w-full">
                    <button 
                      onClick={handleSmartDetect} 
                      disabled={!image || detecting} 
                      className={`px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl label-inter !text-white !mb-0 shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50 !font-bold normal-case`}
                    >
                      <span className="text-base">✨</span> {detecting ? translate('detecting') : translate('smartDetect')}
                    </button>
                    <button onClick={() => cameraInput.current?.click()} className="px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl label-inter !text-white !mb-0 shadow-md flex items-center justify-center gap-2 transition-all !font-bold normal-case">
                      <span className="text-base">📷</span> {translate('camera')}
                    </button>
                    <a href="https://www.pinterest.com/" target="_blank" rel="noopener noreferrer" className="px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl label-inter !text-white !mb-0 shadow-md flex items-center justify-center gap-2 transition-all !font-bold normal-case">
                      <span className="text-base">📌</span> {translate('visitPinterest')}
                    </a>
                  </div>
                  <div className="flex flex-col gap-2">
                    <span className="label-inter text-white">{translate('portraitLink')}</span>
                    <div className="flex gap-2">
                      <input type="text" value={portraitLinkText} onChange={(e) => setPortraitLinkText(e.target.value)} placeholder="Paste image URL..." className="flex-1 p-3 bg-[#12141a] border border-gray-800 rounded-xl text-base focus:ring-2 focus:ring-blue-500 text-white outline-none font-bold" />
                      <button onClick={handleLoadPortraitLink} disabled={portraitLoading || !portraitLinkText.trim()} className="px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-xl label-inter !text-white !mb-0 transition disabled:opacity-50">{portraitLoading ? '...' : 'LOAD'}</button>
                    </div>
                  </div>
                  <div onClick={() => fileInput.current?.click()} className="aspect-square w-full bg-[#12141a] border-2 border-dashed border-gray-800 rounded-[32px] flex flex-col items-center justify-center cursor-pointer overflow-hidden hover:border-blue-500 transition-all group relative">
                    {image ? (
                      <div className="relative w-full h-full">
                        <img src={image} className="w-full h-full object-cover" />
                        
                        {detecting && (
                          <div className="absolute inset-0 overflow-hidden pointer-events-none">
                            <div className="w-full h-1 bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.8)] absolute top-0 animate-scan"></div>
                            <div className="absolute inset-0 bg-indigo-500/10 backdrop-blur-[1px]"></div>
                          </div>
                        )}

                        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition duration-300">
                          <button 
                            onClick={(e) => { e.stopPropagation(); setTempCropImage(image); setIsCroppingInput(true); }} 
                            className="p-3 bg-[#1a1d23]/95 backdrop-blur border border-gray-700 rounded-full shadow-2xl hover:scale-110 transition active:scale-90 text-lg text-white"
                          >
                            ✂️
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center">
                        <span className="text-6xl mb-4 block leading-none">📸</span>
                        <span className="label-inter text-white">{translate('upload')}</span>
                      </div>
                    )}
                  </div>
                  <input type="file" ref={fileInput} className="hidden" onChange={handleUpload} accept="image/*" />
                  <input type="file" ref={cameraInput} className="hidden" onChange={handleUpload} accept="image/*" capture="user" />
                </div>

                <div className="bg-[#1e2229] p-8 rounded-[40px] shadow-sm border border-gray-800 space-y-6">
                  <div className="flex items-center justify-start gap-3">
                    <label className="label-inter text-white border-b border-gray-800 pb-1">{translate('bgRef')}</label>
                    <a href="https://www.pinterest.com/" target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg label-inter !text-white !mb-0 shadow-md flex items-center gap-1 transition-all !font-bold normal-case">
                      <span className="text-sm">📌</span> {translate('visitPinterest')}
                    </a>
                  </div>
                  <div className="space-y-4">
                    <div className="flex flex-col gap-2">
                       <span className="label-inter text-white">{translate('bgPrompt')}</span>
                       <div className="flex gap-2">
                          <textarea value={bgPromptText} onChange={(e) => setBgPromptText(e.target.value)} placeholder="Describe scene..." className="flex-1 p-3 bg-[#12141a] border border-gray-800 rounded-xl text-base focus:ring-2 focus:ring-blue-500 text-white resize-none h-16 outline-none font-bold" />
                          <button onClick={handleGenerateBg} disabled={bgLoading || !bgPromptText} className="w-24 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl label-inter !text-white !mb-0 transition disabled:opacity-50">{bgLoading ? '...' : translate('generateBg')}</button>
                       </div>
                    </div>
                    <div className="flex flex-col gap-2">
                       <span className="label-inter text-white">{translate('bgLink')}</span>
                       <div className="flex gap-2">
                          <input type="text" value={bgLinkText} onChange={(e) => setBgLinkText(e.target.value)} placeholder="Paste background URL..." className="flex-1 p-3 bg-[#12141a] border border-gray-800 rounded-xl text-base focus:ring-2 focus:ring-blue-500 text-white outline-none font-bold" />
                          <button onClick={handleLoadBgLink} disabled={bgLoading || !bgLinkText.trim()} className="w-24 bg-gray-700 hover:bg-gray-600 text-white rounded-xl label-inter !text-white !mb-0 transition disabled:opacity-50">{bgLoading && bgLinkText ? '...' : 'LOAD'}</button>
                       </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Column B: Output Results */}
              <div id="results-container" className="flex flex-col h-full overflow-hidden">
                <div 
                  className="bg-[#1e2229] p-8 rounded-[40px] shadow-sm border border-gray-800 flex flex-col items-center justify-center relative flex-shrink-0 min-h-[150px]"
                  style={{ height: `${topResultHeight}px` }}
                >
                  <div className="absolute top-6 left-8 right-8 flex items-center justify-between">
                    <label className="text-base font-bold text-white uppercase tracking-widest">{translate('resultCaricature')}</label>
                    {result && image && (
                      <button onClick={() => setIsComparing(!isComparing)} className={`px-5 py-2 rounded-full text-sm font-bold uppercase tracking-widest border transition-all ${isComparing ? 'bg-blue-600 border-blue-600 text-white' : 'bg-transparent border-gray-700 text-white hover:text-white'}`}>
                        {translate('compare')}
                      </button>
                    )}
                  </div>
                  
                  {loading ? (
                    <div className="flex flex-col items-center animate-pulse"><div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-6"></div><p className="text-xl font-bold text-blue-400 uppercase tracking-widest">{translate('processing')}</p></div>
                  ) : result ? (
                    <div className="w-full text-center space-y-6 animate-in zoom-in duration-500 px-4">
                      {isComparing && image ? <ComparisonSlider original={image} generated={result} /> : (
                        <div className="relative inline-block group">
                           <img src={result} className="max-w-full max-h-[35vh] aspect-square object-cover rounded-[32px] shadow-2xl border-8 border-[#12141a] ring-1 ring-white/10" />
                           <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition duration-300">
                              <button onClick={() => setIsCropping(true)} className="p-3 bg-[#1a1d23]/95 backdrop-blur border border-gray-700 rounded-full shadow-2xl hover:scale-110 transition active:scale-90 text-lg text-white">✂️</button>
                           </div>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-3 justify-center">
                        <button onClick={handleUseAsSource} className="px-10 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold uppercase tracking-widest shadow-xl shadow-indigo-900 transition transform hover:scale-105 active:scale-95 text-base">{translate('replaceOriginal')}</button>
                        <a 
                          href={result} 
                          download={`${style.replace(/[^a-z0-9]/gi, '_')}_${new Date().toLocaleDateString('vi-VN').replace(/\//g, '-')}.png`} 
                          className="px-10 py-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold uppercase tracking-widest shadow-xl shadow-green-900 transition transform hover:scale-105 active:scale-95 text-base"
                        >
                          {translate('download')}
                        </a>
                        <button onClick={() => setIsCropping(true)} className="px-10 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold uppercase tracking-widest transition transform hover:scale-105 active:scale-95 text-base">{translate('crop')}</button>
                      </div>
                    </div>
                  ) : <div className="text-center opacity-5 grayscale select-none flex flex-col items-center"><span className="text-8xl mb-4 block leading-none">🖌️</span><p className="text-2xl font-bold uppercase tracking-widest architect-font text-white">{translate('resultCaricature')}</p></div>}
                </div>

                {/* Vertical Resizer between Result 1 and Result 2 */}
                <div 
                  onMouseDown={() => setIsResizingVertical(true)}
                  className={`h-10 flex items-center justify-center cursor-ns-resize group/resizer-v relative z-20 flex-shrink-0 transition-all duration-150 ${isResizingVertical ? 'bg-blue-600/30' : 'hover:bg-blue-500/10'}`}
                >
                   <div className="absolute inset-x-0 -top-4 -bottom-4 cursor-ns-resize"></div>
                   <div className={`w-24 h-1.5 rounded-full transition-all ${isResizingVertical ? 'bg-blue-400 shadow-[0_0_15px_rgba(59,130,246,1)] scale-x-110' : 'bg-gray-700 group-hover/resizer-v:bg-blue-400'}`}></div>
                </div>

                <div className="flex-1 bg-[#1e2229] p-8 rounded-[40px] shadow-sm border border-gray-800 flex flex-col items-center justify-center relative min-h-[300px] mb-8">
                  <label className="absolute top-6 left-8 text-base font-bold text-white uppercase tracking-widest">{translate('resultBg')}</label>
                  {bgLoading ? (
                    <div className="flex flex-col items-center animate-pulse"><div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-6"></div><p className="text-xl font-bold text-indigo-400 uppercase tracking-widest">LOADING BG...</p></div>
                  ) : bgImage ? (
                    <div className="w-full text-center space-y-6 animate-in zoom-in duration-500 px-4">
                      <div className="relative inline-block group">
                         <img src={bgImage} className="max-w-full max-h-[35vh] rounded-[32px] shadow-2xl border-8 border-[#12141a] ring-1 ring-white/10" />
                         <button onClick={() => setBgImage(null)} className="absolute top-4 right-4 p-2 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition shadow-lg">✖</button>
                      </div>
                      <div className="flex gap-3 justify-center"><a href={bgImage} download="background.png" className="px-10 py-4 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-bold uppercase tracking-widest transition text-base">SAVE BG</a></div>
                    </div>
                  ) : <div className="text-center opacity-5 grayscale select-none flex flex-col items-center"><span className="text-8xl mb-4 block leading-none">🖼️</span><p className="text-2xl font-bold uppercase tracking-widest architect-font text-white">{translate('resultBg')}</p></div>}
                </div>

                {/* History Section */}
                <div className="bg-[#1e2229] p-8 rounded-[40px] shadow-sm border border-gray-800 flex flex-col relative min-h-[200px] overflow-hidden mb-8 flex-shrink-0">
                  <div className="flex justify-between items-center mb-6">
                    <label className="text-base font-bold text-white uppercase tracking-widest">{translate('history')}</label>
                    <button 
                      onClick={() => setShowClearConfirm(true)} 
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600/10 hover:bg-red-600 text-[11px] text-red-500 hover:text-white font-black uppercase transition-all rounded-lg border border-red-500/20 group/clear"
                    >
                      <Trash2 size={14} className="group-hover/clear:scale-110 transition-transform" />
                      {translate('clearHistory')}
                    </button>
                  </div>
                  {history.length > 0 ? (
                    <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar-h flex-nowrap">
                      {history.map(item => (
                        <div key={item.id} className="relative group/h flex-shrink-0">
                          <div 
                            className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-gray-800 hover:border-blue-500 cursor-pointer transition relative shadow-lg"
                            onClick={() => applyHistory(item)}
                          >
                            <img src={item.result} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/h:opacity-100 flex items-center justify-center transition p-2 text-center">
                              <span className="text-[8px] font-bold text-white uppercase leading-tight">{translate('apply')}</span>
                            </div>
                          </div>
                          <p className="text-[8px] text-gray-500 mt-2 text-center font-bold">{new Date(item.timestamp).toLocaleDateString()}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center opacity-20">
                      <span className="text-4xl mb-2">📜</span>
                      <p className="text-xs font-bold uppercase tracking-widest">No history yet</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </main>
        </div>

        <footer className="bg-[#1a1d23] border-t border-gray-800 py-3 px-8 text-center text-sm font-bold text-white uppercase tracking-[0.4em]">Built with Gemini 2.5 Flash & Imagen 4</footer>
      </div>

      {/* Add Part Modal */}
      {showAddPart && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setShowAddPart(false)}>
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#1e2229] border border-gray-800 p-8 rounded-[32px] shadow-2xl space-y-6"
          >
            <h2 className="text-2xl font-black text-white tracking-widest uppercase">{translate('addComponent')}</h2>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="label-inter text-white text-sm">Tên thành phần / Name</label>
                <input 
                  type="text" value={newPart.name} onChange={(e) => setNewPart(prev => ({...prev, name: e.target.value}))}
                  placeholder="Ví dụ: Răng, Nơ, Mụn..."
                  className="w-full p-4 bg-[#12141a] border border-gray-800 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 font-bold"
                />
              </div>
              <div className="space-y-2">
                <label className="label-inter text-white text-sm">Mô tả / Description</label>
                <textarea 
                  value={newPart.desc} onChange={(e) => setNewPart(prev => ({...prev, desc: e.target.value}))}
                  placeholder="Cách thức cường điệu bộ phận này..."
                  className="w-full p-4 bg-[#12141a] border border-gray-800 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 font-bold h-24 resize-none"
                />
              </div>
            </div>
            <div className="flex gap-4 pt-2">
              <button 
                onClick={() => setShowAddPart(false)}
                className="flex-1 py-4 bg-gray-800 hover:bg-gray-700 text-white rounded-2xl font-bold uppercase tracking-widest transition"
              >
                {translate('cancel')}
              </button>
              <button 
                onClick={handleAddPart}
                disabled={!newPart.name.trim()}
                className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold uppercase tracking-widest transition disabled:opacity-50"
              >
                {translate('save')}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Clear History Confirmation Modal */}
      <AnimatePresence>
        {showClearConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setShowClearConfirm(false)}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-[#1e2229] border border-gray-800 p-8 rounded-[32px] shadow-2xl text-center space-y-6"
            >
              <div className="w-16 h-16 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-2 border border-red-500/30">
                <Trash2 size={32} className="text-red-500" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-black text-white tracking-widest uppercase">{translate('clearConfirmTitle')}</h3>
                <p className="text-sm text-gray-400 font-medium leading-relaxed">
                  {translate('clearConfirmDesc')}
                </p>
              </div>
              <div className="flex gap-4 pt-2">
                <button 
                  onClick={() => setShowClearConfirm(false)}
                  className="flex-1 py-4 bg-gray-800 hover:bg-gray-700 text-white rounded-2xl font-bold uppercase tracking-widest transition"
                >
                  {translate('cancel')}
                </button>
                <button 
                  onClick={() => { setHistory([]); setShowClearConfirm(false); }}
                  className="flex-1 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold uppercase tracking-widest transition shadow-lg shadow-red-900/40"
                >
                  {translate('clearHistory')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Expanded User Request Modal */}
      <AnimatePresence>
        {isUserRequestExpanded && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex flex-col bg-[#0f1115]"
          >
            <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full p-6 md:p-10 space-y-8">
              <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h2 className="text-4xl font-black text-white tracking-tight uppercase">{translate('userRequest')}</h2>
                  <p className="text-gray-500 font-bold tracking-[0.2em] mt-2 italic">NHẬP VÀ CHỈNH SỬA YÊU CẦU CỦA BẠN</p>
                </div>
                <div className="flex gap-4">
                  <button 
                    onClick={() => setIsUserRequestExpanded(false)}
                    className="px-8 py-4 bg-gray-800 hover:bg-gray-700 text-white rounded-2xl font-bold uppercase tracking-widest transition flex items-center gap-2"
                  >
                    <span className="text-xl">⬅️</span> {translate('back')}
                  </button>
                  <button 
                    onClick={() => {
                      setUserRequest(tempUserRequest);
                      setIsUserRequestExpanded(false);
                    }}
                    className="px-10 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold uppercase tracking-widest transition shadow-xl shadow-blue-900/40 flex items-center gap-2"
                  >
                    <span className="text-xl">✅</span> {translate('updateRequest')}
                  </button>
                </div>
              </header>

              <div className="flex-1 min-h-0 bg-[#1e2229] border border-gray-800 rounded-[40px] shadow-2xl p-4 md:p-8 flex flex-col relative overflow-hidden group">
                 <div className="absolute inset-0 bg-blue-600/5 opacity-0 group-focus-within:opacity-100 transition-opacity pointer-events-none"></div>
                 <textarea 
                  value={tempUserRequest} 
                  autoFocus
                  onChange={(e) => setTempUserRequest(e.target.value)} 
                  placeholder={translate('userRequestPlaceholder')}
                  className="w-full h-full bg-transparent text-white text-xl md:text-2xl font-bold p-4 focus:outline-none resize-none custom-scrollbar leading-relaxed"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 opacity-60">
                 <div className="bg-[#1a1d23] p-6 rounded-3xl border border-gray-800">
                    <p className="text-indigo-400 font-black text-xs uppercase tracking-widest mb-3">Mẹo / Tips</p>
                    <p className="text-gray-400 text-sm font-medium leading-relaxed">
                      Các yêu cầu tự động từ thanh trượt có thể được chỉnh sửa trực tiếp tại đây. Bạn có thể thêm các mô tả bổ sung như màu sắc, bối cảnh hoặc các phụ kiện đặc biệt.
                    </p>
                 </div>
                 <div className="bg-[#1a1d23] p-6 rounded-3xl border border-gray-800">
                    <p className="text-emerald-400 font-black text-xs uppercase tracking-widest mb-3">Lưu ý / Notice</p>
                    <p className="text-gray-400 text-sm font-medium leading-relaxed">
                      Nhấp "CẬP NHẬT" để lưu các thay đổi này vào cài đặt dự án của bạn trước khi nhấn "TẠO BIẾM HỌA".
                    </p>
                 </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </LanguageContext.Provider>
  );
};

export default App;
