import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe2, MapPin } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { savePrayerPreference } from '../../services/userService';
import {
  getCountries,
  getStates,
  getCities,
  loadPrayerSelection,
  savePrayerSelection,
} from '../../services/prayerTimesService';
import { CountrySelector } from '../PrayerTimes/CountrySelector';
import { StateSelector } from '../PrayerTimes/StateSelector';
import { CitySelector } from '../PrayerTimes/CitySelector';
import type { ApiUser } from '../../types/api';
import type { PlaceItem, PrayerSelection } from '../../types/prayerTimes';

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

export function PrayerPreferencePanel() {
  const { user, setUser } = useAuth();

  const [countries, setCountries] = useState<PlaceItem[]>([]);
  const [states, setStates] = useState<PlaceItem[]>([]);
  const [cities, setCities] = useState<PlaceItem[]>([]);

  const [countryId, setCountryId] = useState<number | null>(null);
  const [stateId, setStateId] = useState<number | null>(null);
  const [cityId, setCityId] = useState<number | null>(null);

  const [countryName, setCountryName] = useState('');
  const [stateName, setStateName] = useState('');
  const [cityName, setCityName] = useState('');

  const [loadingPlaces, setLoadingPlaces] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const initFromSelection = useCallback(async (saved: PrayerSelection, list: PlaceItem[]) => {
    if (!list.some((c) => c.id === saved.countryId)) return;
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
      }
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const list = await getCountries();
        setCountries(list);

        const profilePref = user ? profileSelection(user) : null;
        const saved = profilePref ?? loadPrayerSelection();
        if (saved) {
          await initFromSelection(saved, list);
        } else if (list.length > 0) {
          const turkey = list.find((c) => c.name.toUpperCase().includes('TÜRK')) ?? list[0];
          setCountryId(turkey.id);
          setCountryName(turkey.name);
          const stateList = await getStates(turkey.id);
          setStates(stateList);
        }
      } catch {
        setError('Konum verileri yüklenemedi.');
      } finally {
        setLoadingPlaces(false);
      }
    };
    void init();
  }, [user, initFromSelection]);

  const handleCountryChange = async (country: PlaceItem) => {
    setCountryId(country.id);
    setCountryName(country.name);
    setStateId(null);
    setStateName('');
    setCityId(null);
    setCityName('');
    setCities([]);
    setProfileSaved(false);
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
    setProfileSaved(false);
    try {
      const cityList = await getCities(state.id);
      setCities(cityList);
      if (countryId) {
        savePrayerSelection({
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

  const handleCityChange = (city: PlaceItem) => {
    setCityId(city.id);
    setCityName(city.name);
    setProfileSaved(false);
    if (countryId && stateId) {
      savePrayerSelection({
        countryId,
        countryName,
        stateId,
        stateName,
        cityId: city.id,
        cityName: city.name,
      });
    }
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
    <div className="space-y-6 text-sm text-gray-600">
      <p>
        Namaz vakitleri için varsayılan konumunuzu seçin. Günlük vakitleri görmek için{' '}
        <Link to="/namaz-vakitleri" className="text-amber-600 hover:underline">
          Namaz Vakitleri
        </Link>{' '}
        sayfasını ziyaret edebilirsiniz.
      </p>

      {error && <p className="text-red-600">{error}</p>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Globe2 className="w-5 h-5 text-amber-600" />
            <h3 className="font-islamic font-semibold text-gray-900">Ülke</h3>
          </div>
          <CountrySelector
            countries={countries}
            selectedId={countryId}
            onChange={handleCountryChange}
            disabled={loadingPlaces}
          />
        </div>
        <div>
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-5 h-5 text-amber-600" />
            <h3 className="font-islamic font-semibold text-gray-900">İl</h3>
          </div>
          <StateSelector
            states={states}
            selectedId={stateId}
            onChange={handleStateChange}
            disabled={!countryId || loadingPlaces}
          />
        </div>
        <div>
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-5 h-5 text-amber-600" />
            <h3 className="font-islamic font-semibold text-gray-900">İlçe</h3>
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
        <div className="text-center space-y-3 pt-2">
          <p className="text-gray-600">
            {countryName} / {stateName} / {cityName}
          </p>
          <button
            type="button"
            onClick={handleSaveToProfile}
            disabled={savingProfile || hasProfilePreference}
            className="text-sm px-4 py-2 rounded-lg bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50 disabled:cursor-default"
          >
            {hasProfilePreference
              ? 'Profilde kayıtlı konum'
              : savingProfile
                ? 'Kaydediliyor...'
                : 'Bu konumu profilime kaydet'}
          </button>
          {profileSaved && (
            <p className="text-green-700 text-sm">Konum profilinize kaydedildi.</p>
          )}
        </div>
      )}
    </div>
  );
}
