export interface PrayerTimes {
  name: string;
  time: string;
}

export interface PlaceItem {
  id: number;
  name: string;
}

export interface PrayerSelection {
  countryId: number;
  countryName: string;
  stateId: number;
  stateName: string;
  cityId: number;
  cityName: string;
}
