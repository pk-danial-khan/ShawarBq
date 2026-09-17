import { useState, useEffect, useRef } from 'react';
import { collection, query, onSnapshot, doc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase/config';
import { Search, Plus, Edit, Trash2, X, Image as ImageIcon, Check, ChevronDown } from 'lucide-react';
import clsx from 'clsx';

type MenuItem = {
  id?: string;
  name: string;
  category: string;
  price?: number;
  priceKg?: number;
  priceHalfKg?: number;
  description: string;
  imageUrl: string;
  available: boolean;
  isPopular: boolean;
};

export default function Menu() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set());

  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [isWeightPriced, setIsWeightPriced] = useState(false);
  const [price, setPrice] = useState('');
  const [priceKg, setPriceKg] = useState('');
  const [priceHalfKg, setPriceHalfKg] = useState('');
  const [description, setDescription] = useState('');
  const [available, setAvailable] = useState(true);
  const [isPopular, setIsPopular] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');

  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Real-time listener
  useEffect(() => {
    const q = query(collection(db, 'menuItems'));
    const unsub = onSnapshot(q, (snap) => {
      const fetched: MenuItem[] = [];
      snap.forEach(d => fetched.push({ id: d.id, ...d.data() } as MenuItem));
      setItems(fetched);
    });
    return () => unsub();
  }, []);

  // Auto-expand all categories on first load
  useEffect(() => {
    if (items.length > 0 && expandedCats.size === 0) {
      const cats = new Set(items.map(i => i.category));
      setExpandedCats(cats);
    }
  }, [items]);

  const categories = Array.from(new Set(items.map(i => i.category)));

  const toggleCategory = (cat: string) => {
    setExpandedCats(prev => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const resetForm = () => {
    setName('');
    setCategory(categories[0] || '');
    setNewCategory('');
    setIsWeightPriced(false);
    setPrice('');
    setPriceKg('');
    setPriceHalfKg('');
    setDescription('');
    setAvailable(true);
    setIsPopular(false);
    setImageUrl('');
    setImageFile(null);
    setImagePreview('');
    setEditingItem(null);
  };

  const openModal = (item?: MenuItem) => {
    resetForm();
    if (item) {
      setEditingItem(item);
      setName(item.name);
      setCategory(item.category);
      if (item.priceKg !== undefined) {
        setIsWeightPriced(true);
        setPriceKg(String(item.priceKg));
        setPriceHalfKg(String(item.priceHalfKg ?? ''));
      } else {
        setIsWeightPriced(false);
        setPrice(String(item.price ?? ''));
      }
      setDescription(item.description);
      setAvailable(item.available);
      setIsPopular(item.isPopular);
      setImageUrl(item.imageUrl);
      setImagePreview(item.imageUrl);
    }
    setIsModalOpen(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // Canvas-based 1:1 center-crop, max 800px, JPEG 0.8
  const processImage = (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('No canvas context'));

        const size = Math.min(img.width, img.height);
        const startX = (img.width - size) / 2;
        const startY = (img.height - size) / 2;
        const finalSize = Math.min(size, 800);

        canvas.width = finalSize;
        canvas.height = finalSize;

        ctx.drawImage(img, startX, startY, size, size, 0, 0, finalSize, finalSize);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error('Blob creation failed'));
          },
          'image/jpeg',
          0.8
        );
      };
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = URL.createObjectURL(file);
    });
  };

  const [saveStatus, setSaveStatus] = useState<string>('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveStatus('Preparing...');

    try {
      const finalCategory = newCategory.trim() ? newCategory.trim() : category;
      let finalImageUrl = imageUrl;

      // Generate doc ID for new items
      let docId = editingItem?.id;
      if (!docId) {
        docId = doc(collection(db, 'menuItems')).id;
      }

      // Handle image upload
      if (imageFile) {
        setSaveStatus('Processing image...');
        const blob = await Promise.race([
          processImage(imageFile),
          new Promise<Blob>((_, reject) => setTimeout(() => reject(new Error('Image processing timed out.')), 5000))
        ]);

        setSaveStatus('Uploading image...');
        const storageRef = ref(storage, `menuItems/${docId}.jpg`);
        
        // Add a 15-second timeout to uploadBytes to catch hanging uploads
        await Promise.race([
          uploadBytes(storageRef, blob),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Image upload timed out. Please ensure Firebase Storage is enabled in your Firebase Console (Storage -> Get Started) and that your storage rules allow writes.')), 15000))
        ]);
        
        setSaveStatus('Getting image URL...');
        finalImageUrl = await getDownloadURL(storageRef);
      }

      setSaveStatus('Saving to database...');
      const payload: Record<string, any> = {
        name: name.trim(),
        category: finalCategory,
        description: description.trim(),
        imageUrl: finalImageUrl,
        available,
        isPopular,
      };

      if (isWeightPriced) {
        payload.priceKg = Number(priceKg);
        payload.priceHalfKg = Number(priceHalfKg);
        // Remove flat price if switching from fixed → weight
        if (editingItem && editingItem.price !== undefined) {
          payload.price = null; // Will be deleted below
        }
      } else {
        payload.price = Number(price);
        // Remove weight prices if switching from weight → fixed
        if (editingItem && editingItem.priceKg !== undefined) {
          payload.priceKg = null;
          payload.priceHalfKg = null;
        }
      }

      // Clean null fields (Firestore deleteField alternative)
      const cleanPayload = Object.fromEntries(
        Object.entries(payload).filter(([, v]) => v !== null)
      );

      if (editingItem) {
        await updateDoc(doc(db, 'menuItems', docId!), cleanPayload);
      } else {
        await setDoc(doc(db, 'menuItems', docId!), cleanPayload);
      }

      setIsModalOpen(false);
      resetForm();
    } catch (error: any) {
      console.error('Save failed:', error);
      alert('Failed to save item: ' + error.message);
    } finally {
      setIsSaving(false);
      setSaveStatus('');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this menu item?')) {
      try {
        await deleteDoc(doc(db, 'menuItems', id));
      } catch (e) {
        alert('Failed to delete item');
      }
    }
  };

  const filteredItems = items.filter(i =>
    i.name.toLowerCase().includes(search.toLowerCase())
  );

  // Group by category
  const groupedItems = filteredItems.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, MenuItem[]>);

  // Sort categories to match a reasonable order
  const CATEGORY_ORDER = ['Tandoor', 'Beverages', 'Sides', 'Extras', 'Burgers', 'Fries', 'BarBQ', 'SpecialItems', 'Shawarma', 'BBQShawarma'];
  const sortedCategories = Object.keys(groupedItems).sort((a, b) => {
    const ai = CATEGORY_ORDER.indexOf(a);
    const bi = CATEGORY_ORDER.indexOf(b);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  return (
    <div className="max-w-6xl mx-auto h-full flex flex-col text-neutral-800 dark:text-neutral-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Menu Manager</h1>
          <p className="text-neutral-500 dark:text-neutral-400 text-sm">
            {items.length} items across {categories.length} categories
          </p>
        </div>
        <button
          onClick={() => openModal()}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-medium transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus size={18} /> Add Item
        </button>
      </div>

      {/* Search */}
      <div className="mb-6 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
        <input
          type="text"
          placeholder="Search menu items..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 pr-4 py-2 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white rounded-lg focus:ring-2 focus:ring-amber-500 outline-none w-full max-w-md transition-colors"
        />
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto pr-1 pb-10 space-y-4">
        {sortedCategories.map(cat => {
          const catItems = groupedItems[cat];
          const isExpanded = expandedCats.has(cat);
          return (
            <div key={cat} className="bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-hidden shadow-sm">
              <button
                onClick={() => toggleCategory(cat)}
                className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-700/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <h2 className="text-base font-bold text-neutral-800 dark:text-white">{cat}</h2>
                  <span className="text-xs font-medium text-neutral-400 bg-neutral-100 dark:bg-neutral-700 px-2 py-0.5 rounded-full">
                    {catItems.length}
                  </span>
                </div>
                <ChevronDown size={18} className={clsx("text-neutral-400 transition-transform", isExpanded && "rotate-180")} />
              </button>

              {isExpanded && (
                <div className="border-t border-neutral-200 dark:border-neutral-700">
                  {/* Mobile: stack cards. Desktop: compact rows */}
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-700/50">
                    {catItems.map(item => (
                      <div
                        key={item.id}
                        className={clsx(
                          "flex items-center gap-3 px-5 py-3 transition-colors",
                          !item.available && "opacity-50"
                        )}
                      >
                        {/* Thumbnail */}
                        <div className="w-12 h-12 rounded-lg bg-neutral-200 dark:bg-neutral-700 overflow-hidden shrink-0">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                          ) : (
                            <ImageIcon className="w-full h-full p-2.5 text-neutral-400" />
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-neutral-900 dark:text-white text-sm truncate">
                              {item.name}
                            </span>
                            {item.isPopular && (
                              <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-full border border-amber-200 dark:border-amber-800 shrink-0">
                                Popular
                              </span>
                            )}
                            {!item.available && (
                              <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-neutral-200 dark:bg-neutral-700 text-neutral-500 dark:text-neutral-400 rounded-full shrink-0">
                                Unavailable
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">
                            {item.priceKg !== undefined
                              ? `PKR ${item.priceKg.toLocaleString()}/kg · ${item.priceHalfKg?.toLocaleString()}/½kg`
                              : `PKR ${item.price?.toLocaleString()}`}
                          </p>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => openModal(item)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                          >
                            <Edit size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id!)}
                            className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {items.length > 0 && sortedCategories.length === 0 && (
          <div className="p-8 text-center text-neutral-500">No items match your search.</div>
        )}
      </div>

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-neutral-900/60 backdrop-blur-sm" onClick={() => !isSaving && setIsModalOpen(false)} />
          <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col z-10 border border-neutral-200 dark:border-neutral-700">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-700 flex justify-between items-center bg-neutral-50 dark:bg-neutral-900/50">
              <h2 className="text-lg font-bold text-neutral-900 dark:text-white">
                {editingItem ? 'Edit Menu Item' : 'Add Menu Item'}
              </h2>
              <button disabled={isSaving} onClick={() => setIsModalOpen(false)} className="p-2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 rounded-full">
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6">
              <form id="menu-form" onSubmit={handleSave} className="space-y-6">
                {/* Image Upload */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">Item Image</label>
                  <div className="flex items-center gap-4">
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="w-24 h-24 rounded-xl border-2 border-dashed border-neutral-300 dark:border-neutral-600 overflow-hidden bg-neutral-50 dark:bg-neutral-900/50 flex items-center justify-center cursor-pointer hover:border-amber-500 transition-colors"
                    >
                      {imagePreview ? (
                        <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center p-2">
                          <ImageIcon className="mx-auto text-neutral-400 mb-1" size={20} />
                          <span className="text-[10px] text-neutral-500">Upload</span>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 text-sm text-neutral-500 dark:text-neutral-400">
                      <p>Upload a photo. It will be auto-cropped to a 1:1 square and optimized.</p>
                      <input type="file" ref={fileInputRef} accept="image/*" onChange={handleImageChange} className="hidden" />
                    </div>
                  </div>
                </div>

                {/* Name & Category */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Name *</label>
                    <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none text-neutral-900 dark:text-white" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Category *</label>
                    <div className="space-y-2">
                      <select value={category} onChange={e => setCategory(e.target.value)} className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none text-neutral-900 dark:text-white">
                        <option value="">-- Select Category --</option>
                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <input type="text" placeholder="Or type new category..." value={newCategory} onChange={e => setNewCategory(e.target.value)} className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none text-sm text-neutral-900 dark:text-white" />
                    </div>
                  </div>
                </div>

                {/* Pricing */}
                <div className="p-4 bg-neutral-50 dark:bg-neutral-900/30 rounded-xl border border-neutral-200 dark:border-neutral-700">
                  <div className="flex items-center justify-between mb-4">
                    <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Pricing</label>
                    <button type="button" onClick={() => setIsWeightPriced(!isWeightPriced)} className="text-sm text-amber-600 dark:text-amber-400 font-medium">
                      Switch to {isWeightPriced ? 'Fixed Price' : 'Weight Based'}
                    </button>
                  </div>

                  {isWeightPriced ? (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1">Price per KG (PKR) *</label>
                        <input type="number" required={isWeightPriced} value={priceKg} onChange={e => setPriceKg(e.target.value)} className="w-full p-2.5 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-lg outline-none text-neutral-900 dark:text-white" />
                      </div>
                      <div>
                        <label className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1">Price per Half KG (PKR) *</label>
                        <input type="number" required={isWeightPriced} value={priceHalfKg} onChange={e => setPriceHalfKg(e.target.value)} className="w-full p-2.5 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-lg outline-none text-neutral-900 dark:text-white" />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1">Price (PKR) *</label>
                      <input type="number" required={!isWeightPriced} value={price} onChange={e => setPrice(e.target.value)} className="w-full p-2.5 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-lg outline-none text-neutral-900 dark:text-white" />
                    </div>
                  )}
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Description</label>
                  <textarea value={description} onChange={e => setDescription(e.target.value)} className="w-full p-2.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none resize-none h-20 text-neutral-900 dark:text-white" />
                </div>

                {/* Toggles */}
                <div className="flex gap-6 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={available} onChange={e => setAvailable(e.target.checked)} className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 bg-white border-neutral-300" />
                    <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Available</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={isPopular} onChange={e => setIsPopular(e.target.checked)} className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 bg-white border-neutral-300" />
                    <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Show in Popular</span>
                  </label>
                </div>
              </form>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900/50 flex justify-end gap-3">
              <button disabled={isSaving} onClick={() => setIsModalOpen(false)} className="px-4 py-2 font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg transition-colors">
                Cancel
              </button>
              <button disabled={isSaving} type="submit" form="menu-form" className="px-6 py-2 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-lg flex items-center gap-2 disabled:opacity-50 transition-colors">
                {isSaving ? (saveStatus || 'Saving...') : <><Check size={18} /> Save Item</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
