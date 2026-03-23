using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

/// <summary>
/// V2: GPS Controller — auto-triggers AR experience when user physically
/// arrives at a Sri Lanka heritage site.
/// 
/// Geofence radii are in meters. Add more sites to the Sites dictionary.
/// </summary>
public class GPSController : MonoBehaviour
{
    [Header("Settings")]
    [SerializeField] float  checkIntervalSeconds = 5f;
    [SerializeField] string defaultMode          = "tourist";
    [SerializeField] string defaultLanguage      = "english";
    [SerializeField] ARSceneController sceneController;

    // (lat, lon, radius_meters)
    private static readonly Dictionary<string, (double lat, double lon, float radius)> Sites = new()
    {
        { "Sigiriya",     (7.9573,  80.7600, 100f) },
        { "Polonnaruwa",  (7.9404,  81.0006, 150f) },
        { "Kandy",        (7.2906,  80.6337, 200f) },
        { "Anuradhapura", (8.3114,  80.4037, 200f) },
        { "Galle",        (6.0535,  80.2210, 150f) },
        { "Dambulla",     (7.8567,  80.6492, 100f) },
    };

    private string _lastTriggeredPlace = "";
    private bool   _gpsStarted         = false;

    IEnumerator Start()
    {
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

    IEnumerator CheckProximityLoop()
    {
        while (true)
        {
            yield return new WaitForSeconds(checkIntervalSeconds);

            if (Input.location.status != LocationServiceStatus.Running) continue;

            var loc = Input.location.lastData;
            foreach (var site in Sites)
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
