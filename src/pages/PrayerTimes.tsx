import React, { useState, useEffect, useCallback } from 'react';
import { MapPin, Globe as Globe2 } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { useAuth } from '../hooks/useAuth';
import { PageHeader } from '../components/PageHeader/PageHeader';
import { PageShell } from '../components/PageShell/PageShell';
import { PageDecor } from '../components/PageDecor/PageDecor';
import { PrayerTimesGrid } from '../components/PrayerTimes/PrayerTimesGrid';
import { savePrayerPreference } from '../services/userService';
import {
  getCountries,
  getStates,
  getCities,
  getPrayerTimes,
  loadPrayerSelection,
  savePrayerSelection,
} from '../services/prayerTimesService';
import { CountrySelector } from '../components/PrayerTimes/CountrySelector';
import { StateSelector } from '../components/PrayerTimes/StateSelector';
import { CitySelector } from '../components/PrayerTimes/CitySelector';
import type { ApiUser } from '../types/api';
import type { PlaceItem, PrayerSelection, PrayerTimes as PrayerTimeItem } from '../types/prayerTimes';

function profileSelection(user: ApiUser): PrayerSelection | null {
  if (!user.prayer_city_id || !user.prayer_country_id || !user.prayer_state_id) return null;
  return {
    countryId: user.prayer_country_id,
    countryName: user.prayer_country_name ?? '',
    stateId: user.prayer_state_id,
    stateName: user.prayer_state_name ?? '',
    cityId: user.prayer_city_id,
    cityName: user.prayer_city_name ?? '',
  };
}

export function PrayerTimes() {
  const { user, setUser } = useAuth();

  useSEO({
    title: 'Namaz Vakitleri',
    description: 'Diyanet İşleri Başkanlığı verileriyle günlük namaz vakitlerini öğrenin.',
    canonical: '/namaz-vakitleri',
  });

  const [countries, setCountries] = useState<PlaceItem[]>([]);
  const [states, setStates] = useState<PlaceItem[]>([]);
  const [cities, setCities] = useState<PlaceItem[]>([]);

  const [countryId, setCountryId] = useState<number | null>(null);
  const [stateId, setStateId] = useState<number | null>(null);
  const [cityId, setCityId] = useState<number | null>(null);

  const [countryName, setCountryName] = useState('');
  const [stateName, setStateName] = useState('');
  const [cityName, setCityName] = useState('');

  const [prayerTimes, setPrayerTimes] = useState<PrayerTimeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPlaces, setLoadingPlaces] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const loadTimes = useCallback(async (selectedCityId: number) => {
    try {
      setLoading(true);
      setError(null);
      const times = await getPrayerTimes(selectedCityId);
      setPrayerTimes(times);
    } catch {
      setError('Namaz vakitleri yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const list = await getCountries();
        setCountries(list);

        const profilePref = user ? profileSelection(user) : null;
        const saved = profilePref ?? loadPrayerSelection();
        if (saved && list.some((c) => c.id === saved.countryId)) {
          setCountryId(saved.countryId);
          setCountryName(saved.countryName);
          const stateList = await getStates(saved.countryId);
          setStates(stateList);
          if (stateList.some((s) => s.id === saved.stateId)) {
            setStateId(saved.stateId);
            setStateName(saved.stateName);
            const cityList = await getCities(saved.stateId);
            setCities(cityList);
            if (cityList.some((c) => c.id === saved.cityId)) {
              setCityId(saved.cityId);
              setCityName(saved.cityName);
              await loadTimes(saved.cityId);
            }
          }
        } else if (list.length > 0) {
          const turkey = list.find((c) => c.name.toUpperCase().includes('TÜRK')) ?? list[0];
          setCountryId(turkey.id);
          setCountryName(turkey.name);
          const stateList = await getStates(turkey.id);
          setStates(stateList);
          if (stateList.length > 0) {
            const istanbul = stateList.find((s) => s.name.toUpperCase().includes('İSTANBUL')) ?? stateList[0];
            setStateId(istanbul.id);
            setStateName(istanbul.name);
            const cityList = await getCities(istanbul.id);
            setCities(cityList);
            if (cityList.length > 0) {
              setCityId(cityList[0].id);
              setCityName(cityList[0].name);
              await loadTimes(cityList[0].id);
            }
          }
        }
      } catch {
        setError('Konum verileri yüklenemedi. Lütfen daha sonra tekrar deneyin.');
      } finally {
        setLoadingPlaces(false);
        setLoading(false);
      }
    };
    init();
  }, [loadTimes, user]);

  const persistSelection = (selection: PrayerSelection) => {
    savePrayerSelection(selection);
  };

  const handleCountryChange = async (country: PlaceItem) => {
    setCountryId(country.id);
    setCountryName(country.name);
    setStateId(null);
    setStateName('');
    setCityId(null);
    setCityName('');
    setCities([]);
    setPrayerTimes([]);
    try {
      const stateList = await getStates(country.id);
      setStates(stateList);
    } catch {
      setError('İl listesi yüklenemedi.');
    }
  };

  const handleStateChange = async (state: PlaceItem) => {
    setStateId(state.id);
    setStateName(state.name);
    setCityId(null);
    setCityName('');
    setPrayerTimes([]);
    try {
      const cityList = await getCities(state.id);
      setCities(cityList);
      if (countryId) {
        persistSelection({
          countryId,
          countryName,
          stateId: state.id,
          stateName: state.name,
          cityId: 0,
          cityName: '',
        });
      }
    } catch {
      setError('Şehir listesi yüklenemedi.');
    }
  };

  const handleCityChange = async (city: PlaceItem) => {
    setCityId(city.id);
    setCityName(city.name);
    if (countryId && stateId) {
      persistSelection({
        countryId,
        countryName,
        stateId,
        stateName,
        cityId: city.id,
        cityName: city.name,
      });
    }
    await loadTimes(city.id);
    setProfileSaved(false);
  };

  const handleSaveToProfile = async () => {
    if (!user || !countryId || !stateId || !cityId) return;
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      const updated = await savePrayerPreference({
        countryId,
        countryName,
        stateId,
        stateName,
        cityId,
        cityName,
      });
      setUser(updated);
      setProfileSaved(true);
    } catch {
      setError('Profil tercihi kaydedilemedi.');
    } finally {
      setSavingProfile(false);
    }
  };

  const hasProfilePreference =
    !!user?.prayer_city_id &&
    user.prayer_city_id === cityId &&
    user.prayer_state_id === stateId &&
    user.prayer_country_id === countryId;

  return (
    <PageShell>
        <PageHeader
          title="Namaz Vakitleri"
          subtitle="Diyanet İşleri Başkanlığı resmi verileri"
          decorated
        />

        <PageDecor>
        <div className="theme-card rounded-xl shadow-lg p-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <Globe2 className="w-6 h-6 text-amber-600" />
                <h2 className="text-lg font-islamic font-semibold text-gray-900">Ülke</h2>
              </div>
              <CountrySelector
                countries={countries}
                selectedId={countryId}
                onChange={handleCountryChange}
                disabled={loadingPlaces}
              />
            </div>

            <div>
              <div className="flex items-center gap-3 mb-4">
                <MapPin className="w-6 h-6 text-amber-600" />
                <h2 className="text-lg font-islamic font-semibold text-gray-900">İl</h2>
              </div>
              <StateSelector
                states={states}
                selectedId={stateId}
                onChange={handleStateChange}
                disabled={!countryId || loadingPlaces}
              />
            </div>

            <div>
              <div className="flex items-center gap-3 mb-4">
                <MapPin className="w-6 h-6 text-amber-600" />
                <h2 className="text-lg font-islamic font-semibold text-gray-900">İlçe</h2>
              </div>
              <CitySelector
                cities={cities}
                selectedId={cityId}
                onChange={handleCityChange}
                disabled={!stateId || loadingPlaces}
              />
            </div>
          </div>

          {cityName && (
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-amber-100 pt-6">
              <p className="text-gray-600 text-sm">
                <span className="font-medium text-gray-800">Seçili konum:</span>{' '}
                {countryName} / {stateName} / {cityName}
              </p>
              <div className="flex flex-col sm:items-end gap-1">
                {user && cityId && (
                  <button
                    type="button"
                    onClick={handleSaveToProfile}
                    disabled={savingProfile || hasProfilePreference}
                    className="text-sm px-4 py-2 rounded-lg bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50 disabled:cursor-default whitespace-nowrap"
                  >
                    {hasProfilePreference
                      ? 'Profilde kayıtlı'
                      : savingProfile
                        ? 'Kaydediliyor...'
                        : 'Profilime kaydet'}
                  </button>
                )}
                {profileSaved && (
                  <p className="text-green-700 text-xs">Konum kaydedildi.</p>
                )}
              </div>
            </div>
          )}

          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-amber-600 border-t-transparent" />
            </div>
          ) : error ? (
            <div className="text-center py-8 text-red-600">{error}</div>
          ) : prayerTimes.length > 0 ? (
            <PrayerTimesGrid times={prayerTimes} />
          ) : null}
        </div>
        </PageDecor>
    </PageShell>
  );
}
