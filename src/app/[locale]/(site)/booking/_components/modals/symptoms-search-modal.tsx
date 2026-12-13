"use client"
import { useState } from "react"
import { X, Search } from "lucide-react"

interface SymptomsSearchModalProps {
  isOpen: boolean
  onClose: () => void
  onSelect: (symptoms: string[]) => void
}

interface Symptom {
  id: number
  name: string
  category: string
  icon: string
}

export default function SymptomsSearchModal({ isOpen, onClose, onSelect }: SymptomsSearchModalProps) {
  const [selectedSymptoms, setSelectedSymptoms] = useState<number[]>([])
  const [searchQuery, setSearchQuery] = useState("")

  const symptoms: Symptom[] = [
    { id: 1, name: "صداع", category: "الرأس", icon: "🤕" },
    { id: 2, name: "ألم في الظهر", category: "العظام", icon: "🦴" },
    { id: 3, name: "ارتجاع المريء", category: "الهضم", icon: "🫃" },
    { id: 4, name: "تساقط الشعر", category: "الجلد", icon: "💇" },
    { id: 5, name: "ألم في الصدر", category: "القلب", icon: "❤️" },
    { id: 6, name: "ضيق في التنفس", category: "الرئة", icon: "🫁" },
    { id: 7, name: "حب الشباب", category: "الجلد", icon: "😷" },
    { id: 8, name: "ألم في البطن", category: "الهضم", icon: "🤰" },
    { id: 9, name: "دوخة", category: "الرأس", icon: "😵" },
    { id: 10, name: "ألم في المفاصل", category: "العظام", icon: "🦴" },
    { id: 11, name: "حمى", category: "عام", icon: "🌡️" },
    { id: 12, name: "سعال", category: "الرئة", icon: "😷" },
  ]

  const filteredSymptoms = symptoms.filter(
    (symptom) =>
      symptom.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      symptom.category.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const toggleSymptom = (symptomId: number) => {
    setSelectedSymptoms((prev) =>
      prev.includes(symptomId) ? prev.filter((id) => id !== symptomId) : [...prev, symptomId],
    )
  }

  const handleConfirm = () => {
    const selectedSymptomNames = symptoms
      .filter((symptom) => selectedSymptoms.includes(symptom.id))
      .map((symptom) => symptom.name)

    onSelect(selectedSymptomNames)
  }
//@ts-ignore
  const categories = [...new Set(symptoms.map((s) => s.category))]

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[10000] flex items-end justify-center overflow-y-auto bg-brand-950/45 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="relative w-full max-w-4xl max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-4xl bg-white shadow-lift animate-sheet-up sm:max-h-[90vh] sm:rounded-3xl sm:animate-none">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur rounded-t-4xl sm:rounded-t-3xl border-b border-line-soft p-4 sm:p-6 flex justify-between items-center">
          <h2 className="text-heading-sm font-bold text-brand">البحث حسب الأعراض</h2>
          <button onClick={onClose} className="flex size-10 items-center justify-center rounded-full bg-surface-subtle text-ink-soft transition hover:bg-brand-100 hover:text-brand">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Search Bar */}
          <div className="relative">
            <input
              type="text"
              placeholder="ابحث عن الأعراض..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-line p-4 ps-12 text-start focus:outline-none focus:ring-2 focus:ring-sky"
            />
            <Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-subtle" />
          </div>

          {/* Selected Symptoms Count */}
          {selectedSymptoms.length > 0 && (
            <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl">
              <p className="text-brand font-medium">تم اختيار {selectedSymptoms.length} من الأعراض</p>
            </div>
          )}

          {/* Symptoms by Category */}
          {categories.map((category) => {
            const categorySymptoms = filteredSymptoms.filter((s) => s.category === category)
            if (categorySymptoms.length === 0) return null

            return (
              <div key={category} className="space-y-4">
                <h3 className="text-lg font-semibold text-ink border-b border-line-soft pb-2">أعراض {category}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {categorySymptoms.map((symptom) => {
                    const isSelected = selectedSymptoms.includes(symptom.id)
                    return (
                      <button
                        key={symptom.id}
                        onClick={() => toggleSymptom(symptom.id)}
                        className={`p-4 rounded-xl border-2 transition-all hover:scale-105 ${
                          isSelected
                            ? "border-brand bg-sky-50 shadow-soft"
                            : "border-line-soft bg-white hover:border-sky shadow-xs hover:shadow-soft"
                        }`}
                      >
                        <div className="flex flex-col items-center gap-3">
                          <div className={`text-3xl p-3 rounded-full ${isSelected ? "bg-sky-200" : "bg-brand-50"}`}>
                            {symptom.icon}
                          </div>
                          <div className="text-center">
                            <h4 className={`font-medium ${isSelected ? "text-sky" : "text-ink"}`}>
                              {symptom.name}
                            </h4>
                            <p className="text-xs text-ink-muted mt-1">{symptom.category}</p>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}

          {/* No Results */}
          {filteredSymptoms.length === 0 && (
            <div className="text-center py-12">
              <Search className="w-12 h-12 text-ink-subtle mx-auto mb-4" />
              <p className="text-ink-soft">لم يتم العثور على أعراض مطابقة</p>
              <p className="text-sm text-ink-muted mt-2">جرب البحث بكلمات أخرى</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-4 pt-6 border-t border-line-soft">
            <button
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-line text-ink-soft rounded-xl hover:bg-surface-subtle"
            >
              إلغاء
            </button>
            <button
              onClick={handleConfirm}
              disabled={selectedSymptoms.length === 0}
              className="flex-1 px-6 py-3 bg-brand text-white rounded-xl hover:bg-brand-950 disabled:bg-line disabled:cursor-not-allowed"
            >
              تأكيد الاختيار ({selectedSymptoms.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
