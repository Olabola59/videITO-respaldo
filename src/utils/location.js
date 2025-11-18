// location.js (Proyecto A)

import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

/**
 * Obtiene país o región basándose en coordenadas del usuario.
 * @param {number} lat
 * @param {number} lng
 */
export const getLocationFromCoords = async (lat, lng) => {
  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${process.env.GOOGLE_MAPS_API_KEY}`;
    const { data } = await axios.get(url);

    if (data.results.length === 0) return null;

    const addressComponents = data.results[0].address_components;
    const country = addressComponents.find((comp) =>
      comp.types.includes("country")
    );

    return country ? country.long_name : null;
  } catch (error) {
    console.error("Error obteniendo país:", error.message);
    return null;
  }
};

/**
 * 🔥 Convierte un texto ("Oaxaca", "Japón", "España") → { lat, lng, country }
 */
export const getCoordsFromPlaceName = async (placeName) => {
  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
      placeName
    )}&key=${apiKey}`;

    const { data } = await axios.get(url);

    if (!data.results || data.results.length === 0) {
      console.log("⚠️ No se encontraron coordenadas, usando Oaxaca por defecto");
      return {
        lat: 17.0732,
        lng: -96.7266,
        country: "Mexico",
      };
    }

    const result = data.results[0];
    const loc = result.geometry.location;

    const countryComp = result.address_components.find((c) =>
      c.types.includes("country")
    );

    return {
      lat: loc.lat,
      lng: loc.lng,
      country: countryComp ? countryComp.long_name : null,
    };
  } catch (error) {
    console.error("Error en getCoordsFromPlaceName:", error.message);
    return {
      lat: 17.0732,
      lng: -96.7266,
      country: "Mexico",
    };
  }
};
