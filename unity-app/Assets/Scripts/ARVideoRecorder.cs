using UnityEngine;
using System.IO;

#if UNITY_EDITOR
using UnityEditor.Recorder;
using UnityEditor.Recorder.Input;
#endif

public class ARVideoRecorder : MonoBehaviour
{
    [Header("Recording Settings")]
    public string outputFileName = "AR_Experience_Video";
    public int frameRate = 30;
    
#if UNITY_EDITOR
    private RecorderController recorderController;
    private bool isRecording = false;

    void Start()
    {
        InitializeRecorder();
    }

    void InitializeRecorder()
    {
        var controllerSettings = ScriptableObject.CreateInstance<RecorderControllerSettings>();
        recorderController = new RecorderController(controllerSettings);

        var videoRecorder = ScriptableObject.CreateInstance<MovieRecorderSettings>();
        videoRecorder.name = "Vortex AR Recorder";
        videoRecorder.Enabled = true;

        // Save path logic
        string path = Path.Combine(Application.persistentDataPath, "Recordings");
        if (!Directory.Exists(path)) Directory.CreateDirectory(path);
        
        videoRecorder.OutputFile = Path.Combine(path, outputFileName);
        videoRecorder.EncoderSettings = new CoreEncoderSettings 
        { 
            EncodingQuality = CoreEncoderSettings.VideoEncodingQuality.High 
        };

        videoRecorder.ImageInputSettings = new GameViewInputSettings();

        controllerSettings.AddRecorderSettings(videoRecorder);
        controllerSettings.SetRecordModeToManual();
        controllerSettings.FrameRate = frameRate;

        recorderController.PrepareRecording();
    }

    public void StartRecording()
    {
        if (isRecording) return;
        recorderController.StartRecording();
        isRecording = true;
        Debug.Log("[Vortex] AR Recording Started...");
    }

    public void StopRecording()
    {
        if (!isRecording) return;
        recorderController.StopRecording();
        isRecording = false;
        Debug.Log("[Vortex] AR Recording Saved to: " + Application.persistentDataPath);
    }
#else
    public void StartRecording() { Debug.LogWarning("Recording only supported in Editor/High-end mobile with specialized plugins."); }
    public void StopRecording() { }
#endif
}
