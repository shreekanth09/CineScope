import { useState, useEffect } from "react";

// Multiple API keys for fallback
const API_KEYS = ["f84fc31d", "b9bd48a6", "8265bd1c", "2dca5024"];
let currentKeyIndex = 0;

export function useMovies(query) {
  const [movies, setMovies] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(
    function () {
      console.log("useMovies effect triggered with query:", query);
      
      const controller = new AbortController();

      async function fetchMovies() {
        try {
          setIsLoading(true);
          setError("");

          let res;
          let data;
          let lastError;

          // Try different API keys if one fails
          for (let i = 0; i < API_KEYS.length; i++) {
            try {
              const keyToTry = API_KEYS[(currentKeyIndex + i) % API_KEYS.length];
              res = await fetch(
                `https://www.omdbapi.com/?apikey=${keyToTry}&s=${encodeURIComponent(query)}`,
                { signal: controller.signal }
              );

              if (!res.ok) {
                throw new Error(`HTTP error! status: ${res.status}`);
              }

              data = await res.json();
              
              if (data.Response === "False" && data.Error === "Invalid API key!") {
                throw new Error("Invalid API key");
              }
              
              // If we get here, the API call was successful
              currentKeyIndex = (currentKeyIndex + i) % API_KEYS.length;
              break;
            } catch (keyError) {
              lastError = keyError;
              if (i === API_KEYS.length - 1) {
                throw lastError;
              }
            }
          }

          if (data.Response === "False") {
            throw new Error(data.Error || "Movie not found");
          }

          console.log("Movies found:", data.Search?.length || 0);
          setMovies(data.Search || []);
          setError("");
        } catch (err) {
          if (err.name !== "AbortError") {
            console.error("Movie search error:", err.message);
            setError(err.message);
          }
        } finally {
          setIsLoading(false);
        }
      }

      if (query.length < 3) {
        console.log("Query too short, clearing movies");
        setMovies([]);
        setError("");
        return;
      }

      fetchMovies();

      return function () {
        controller.abort();
      };
    },
    [query]
  );

  return { movies, isLoading, error };
}
