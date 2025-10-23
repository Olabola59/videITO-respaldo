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
