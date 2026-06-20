import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';
import {
  getAdminHadiths,
  createHadith,
  updateHadith,
  deleteHadith,
} from '../../services/adminService';
import type { Hadith } from '../../types/api';
import { HadithForm } from './HadithForm';
import { Pagination } from '../Hadiths/Pagination';

const PAGE_SIZE = 20;

export function HadithManager() {
  const [hadiths, setHadiths] = useState<Hadith[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [searchId, setSearchId] = useState('');
  const [appliedId, setAppliedId] = useState<number | undefined>(undefined);
  const [showForm, setShowForm] = useState(false);
  const [editingHadith, setEditingHadith] = useState<Hadith | null>(null);
  const [loading, setLoading] = useState(true);

  const loadHadiths = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminHadiths(page, PAGE_SIZE, { id: appliedId });
      setHadiths(data.hadiths as Hadith[]);
      setCount(data.count);
    } finally {
      setLoading(false);
    }
  }, [page, appliedId]);

  useEffect(() => {
    loadHadiths();
  }, [loadHadiths]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = searchId.trim() ? parseInt(searchId.trim(), 10) : undefined;
    setAppliedId(parsed && parsed > 0 ? parsed : undefined);
    setPage(1);
  };

  const clearSearch = () => {
    setSearchId('');
    setAppliedId(undefined);
    setPage(1);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bu hadisi silmek istediğinize emin misiniz?')) return;
    await deleteHadith(id);
    await loadHadiths();
  };

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="number"
              min={1}
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="Hadis no (ID)"
              className="theme-input pl-9 pr-3 py-2 border border-gray-300 rounded-md w-44 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 admin-search-btn rounded-md text-sm"
          >
            Ara
          </button>
          {appliedId != null && (
            <button
              type="button"
              onClick={clearSearch}
              className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900"
            >
              Temizle
            </button>
          )}
        </form>
        <button
          onClick={() => {
            setEditingHadith(null);
            setShowForm(!showForm);
          }}
          className="flex items-center gap-2 bg-amber-600 text-white px-4 py-2 rounded-md hover:bg-amber-700"
        >
          <Plus className="w-5 h-5" />
          Yeni Hadis Ekle
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h2 className="text-xl font-islamic font-semibold text-gray-900 mb-6">
            {editingHadith ? 'Hadisi Düzenle' : 'Yeni Hadis Ekle'}
          </h2>
          <HadithForm
            initialData={editingHadith || undefined}
            onSubmit={async (data) => {
              if (editingHadith) {
                await updateHadith(editingHadith.id, data);
              } else {
                await createHadith(data);
              }
              setShowForm(false);
              setEditingHadith(null);
              await loadHadiths();
            }}
          />
        </div>
      )}

      <div className="bg-white rounded-xl shadow-lg overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-gray-500">Yükleniyor...</p>
        ) : (
          <>
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase w-20">
                    No
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Hadis
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Ravi
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Kaynak
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    İşlemler
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {hadiths.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-sm text-gray-500">
                      Hadis bulunamadı.
                    </td>
                  </tr>
                ) : (
                  hadiths.map((hadith) => (
                    <tr key={hadith.id}>
                      <td className="px-6 py-4 text-sm font-medium text-amber-700">{hadith.id}</td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 max-w-md line-clamp-3">{hadith.content}</div>
                      </td>
                      <td className="px-6 py-4 text-sm">{hadith.narrator}</td>
                      <td className="px-6 py-4 text-sm max-w-xs truncate">{hadith.source}</td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => {
                            setEditingHadith(hadith);
                            setShowForm(true);
                          }}
                          className="text-amber-600 hover:text-amber-900 mr-4"
                        >
                          <Edit2 className="w-5 h-5 inline" />
                        </button>
                        <button
                          onClick={() => handleDelete(hadith.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 className="w-5 h-5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div className="px-4 pb-4">
                <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
              </div>
            )}
          </>
        )}
      </div>
      {!loading && (
        <p className="text-xs text-gray-500 mt-2">
          Toplam {count} hadis
          {appliedId != null ? ` (filtre: #${appliedId})` : ''}
        </p>
      )}
    </>
  );
}
