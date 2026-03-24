using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Networking;
using Newtonsoft.Json;

/// <summary>
/// V4: GPS Controller — auto-triggers AR experience when user physically
/// arrives at a Sri Lanka heritage site. Site list is synced from the
/// server (/admin/active-triggers) on startup, with fallback to hardcoded coords.
/// </summary>
public class GPSController : MonoBehaviour
{
    [Header("Settings")]
    [SerializeField] float  checkIntervalSeconds = 5f;
    [SerializeField] string defaultMode          = "tourist";
    [SerializeField] string defaultLanguage      = "english";
    [SerializeField] string apiBaseUrl           = "http://localhost:8000";
    [SerializeField] ARSceneController sceneController;

    // Hardcoded fallback sites (lat, lon, radius_meters)
    private static readonly Dictionary<string, (double lat, double lon, float radius)> FallbackSites = new()
    {
        { "Sigiriya",     (7.9573,  80.7600, 100f) },
        { "Polonnaruwa",  (7.9404,  81.0006, 150f) },
        { "Kandy",        (7.2906,  80.6337, 200f) },
        { "Anuradhapura", (8.3114,  80.4037, 200f) },
        { "Galle",        (6.0535,  80.2210, 150f) },
        { "Dambulla",     (7.8567,  80.6492, 100f) },
    };

    // Runtime sites: populated from server + fallback
    private Dictionary<string, (double lat, double lon, float radius)> _activeSites = new();

    private string _lastTriggeredPlace = "";
    private bool   _gpsStarted         = false;

    [System.Serializable]
    private class TriggerJobResponse
    {
        public string place;
        public string trigger_type;
        public float  gps_lat;
        public float  gps_lon;
        public float  gps_radius;
    }

    IEnumerator Start()
    {
        // Step 1: Load server-assigned GPS triggers
        yield return StartCoroutine(FetchServerTriggers());

        // Step 2: Merge fallback sites
        foreach (var site in FallbackSites)
            if (!_activeSites.ContainsKey(site.Key))
                _activeSites[site.Key] = site.Value;

        // Step 3: Start GPS
        if (!Input.location.isEnabledByUser)
        {
            Debug.LogWarning("[GPS] Location not enabled by user.");
            yield break;
        }

        Input.location.Start(desiredAccuracyInMeters: 5f, updateDistanceInMeters: 10f);
        int timeout = 10;
        while (Input.location.status == LocationServiceStatus.Initializing && timeout > 0)
        {
            yield return new WaitForSeconds(1f);
            timeout--;
        }

        if (Input.location.status != LocationServiceStatus.Running)
        {
            Debug.LogWarning("[GPS] Failed to start.");
            yield break;
        }

        _gpsStarted = true;
        Debug.Log("[GPS] Running.");
        StartCoroutine(CheckProximityLoop());
    }

    private IEnumerator FetchServerTriggers()
    {
        string url = $"{apiBaseUrl}/admin/active-gps-triggers";
        using var req = UnityWebRequest.Get(url);
        yield return req.SendWebRequest();

        if (req.result == UnityWebRequest.Result.Success)
        {
            var triggers = JsonConvert.DeserializeObject<List<TriggerJobResponse>>(req.downloadHandler.text);
            if (triggers != null)
            {
                foreach (var t in triggers)
                {
                    if (t.trigger_type == "gps" && !string.IsNullOrEmpty(t.place))
                    {
                        _activeSites[t.place] = (t.gps_lat, t.gps_lon, t.gps_radius > 0 ? t.gps_radius : 100f);
                        Debug.Log($"[GPS] Loaded server trigger for {t.place} at ({t.gps_lat},{t.gps_lon}) r={t.gps_radius}m");
                    }
                }
            }
        }
        else
        {
            Debug.LogWarning($"[GPS] Could not fetch server triggers ({req.responseCode}). Using fallback.");
        }
    }

    IEnumerator CheckProximityLoop()
    {
        while (true)
        {
            yield return new WaitForSeconds(checkIntervalSeconds);

            if (Input.location.status != LocationServiceStatus.Running) continue;

            var loc = Input.location.lastData;
            foreach (var site in _activeSites)
            {
                float dist = HaversineDistance(loc.latitude, loc.longitude,
                                               site.Value.lat, site.Value.lon);
                if (dist <= site.Value.radius && _lastTriggeredPlace != site.Key)
                {
                    Debug.Log($"[GPS] Arrived at {site.Key} (dist={dist:F0}m)");
                    _lastTriggeredPlace = site.Key;
                    sceneController?.LoadARScene(site.Key, defaultMode, defaultLanguage, Vector3.zero);
                }
            }
        }
    }

    /// <summary>Haversine formula — distance in metres between two GPS coords.</summary>
    private static float HaversineDistance(double lat1, double lon1, double lat2, double lon2)
    {
        const double R = 6371000; // Earth radius in metres
        double dLat = (lat2 - lat1) * Math.PI / 180;
        double dLon = (lon2 - lon1) * Math.PI / 180;
        double a    = Math.Sin(dLat / 2) * Math.Sin(dLat / 2)
                    + Math.Cos(lat1 * Math.PI / 180) * Math.Cos(lat2 * Math.PI / 180)
                    * Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
        double c    = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
        return (float)(R * c);
    }

    void OnDisable()
    {
        if (_gpsStarted) Input.location.Stop();
    }
}
