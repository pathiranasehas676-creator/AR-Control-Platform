using UnityEngine;
using UnityEditor;
using UnityEngine.UI;
using UnityEngine.AI;
using UnityEngine.XR.ARFoundation;
using UnityEngine.VFX;
using System.Collections.Generic;
using UnityEditor.SceneManagement;
using System.IO;

namespace Antigravity.Editor
{
    public class ProjectSetup : EditorWindow
    {
        [MenuItem("Antigravity/Fully Setup God-Tier Project")]
        public static void SetupProject()
        {
            Debug.Log("--- Starting Antigravity God-Tier Setup ---");

            EnsureDirectories();
            CreateMaterials();
            CreateAvatarPrefab();
            CreateARPlacementIndicatorPrefab();
            CreateUIPrefab();
            CreateVFXTemplate();
            CreateMainARScene();

            Debug.Log("--- Setup Complete! Project is Ready to Run ---");
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
        }

        private static void CreateMainARScene()
        {
            // Ensure Scenes directory exists
            if (!AssetDatabase.IsValidFolder("Assets/Scenes"))
                AssetDatabase.CreateFolder("Assets", "Scenes");

            // Create a new scene with AR components
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene);
            scene.name = "MainARScene";

            // Add AR Session
            GameObject sessionGo = new GameObject("AR Session");
            sessionGo.AddComponent<ARSession>();
            sessionGo.AddComponent<ARInputManager>();

            // Add AR Session Origin
            GameObject originGo = new GameObject("AR Session Origin");
            ARSessionOrigin origin = originGo.AddComponent<ARSessionOrigin>();
            
            GameObject cameraGo = new GameObject("AR Camera");
            cameraGo.transform.SetParent(originGo.transform);
            Camera camera = cameraGo.AddComponent<Camera>();
            camera.clearFlags = CameraClearFlags.Color;
            camera.backgroundColor = Color.black;
            cameraGo.AddComponent<ARCameraManager>();
            cameraGo.AddComponent<ARCameraBackground>();
            origin.camera = camera;

            // Add Managers
            originGo.AddComponent<ARPlaneManager>();
            originGo.AddComponent<ARRaycastManager>();
            
            // Add AppManager (Core Central Brain)
            GameObject appMgrGo = new GameObject("AppManager");
            var appMgr = appMgrGo.AddComponent<Core.AppManager>();
            appMgrGo.AddComponent<Core.APIClient>();
            appMgrGo.AddComponent<AI.AIManager>();
            appMgrGo.AddComponent<AI.VoiceManager>().audioSource = appMgrGo.AddComponent<AudioSource>();
            appMgrGo.AddComponent<AI.ModelLoader>();

            // Link Scene Objects from Prefabs
            var uiPrefab = AssetDatabase.LoadAssetAtPath<GameObject>("Assets/Prefabs/UI.prefab");
            if (uiPrefab != null) PrefabUtility.InstantiatePrefab(uiPrefab);

            var avatarPrefab = AssetDatabase.LoadAssetAtPath<GameObject>("Assets/Prefabs/Avatar.prefab");
            var indicatorPrefab = AssetDatabase.LoadAssetAtPath<GameObject>("Assets/Prefabs/ARPlacementIndicator.prefab");
            
            // Inject references into ARPlacementManager
            var placementMgr = appMgrGo.AddComponent<AR.ARPlacementManager>();
            placementMgr.objectToPlace = avatarPrefab;
            if (indicatorPrefab != null)
            {
                placementMgr.placementIndicator = PrefabUtility.InstantiatePrefab(indicatorPrefab) as GameObject;
            }

            // Save and Add to Build Settings
            string scenePath = "Assets/Scenes/MainARScene.unity";
            EditorSceneManager.SaveScene(scene, scenePath);
            
            var buildScenes = new List<EditorBuildSettingsScene>(EditorBuildSettings.scenes);
            if (!buildScenes.Exists(s => s.path == scenePath))
            {
                buildScenes.Add(new EditorBuildSettingsScene(scenePath, true));
                EditorBuildSettings.scenes = buildScenes.ToArray();
            }

            Debug.Log("Created & Configured Scene: MainARScene and added to Build Settings.");
            
            // Auto-open the scene
            EditorSceneManager.OpenScene(scenePath);
        }

        private static void EnsureDirectories()
        {
            string[] dirs = { "Assets/Prefabs", "Assets/VFX", "Assets/Models", "Assets/Audio", "Assets/Materials", "Assets/Scenes" };
            foreach (var dir in dirs)
            {
                if (!AssetDatabase.IsValidFolder(dir))
                {
                    string parent = Path.GetDirectoryName(dir);
                    string name = Path.GetFileName(dir);
                    AssetDatabase.CreateFolder(parent, name);
                }
            }
        }

        private static void CreateMaterials()
        {
            // Transparent Green
            Material green = new Material(Shader.Find("Standard"));
            green.color = new Color(0, 1, 0, 0.5f);
            green.SetInt("_SrcBlend", (int)UnityEngine.Rendering.BlendMode.SrcAlpha);
            green.SetInt("_DstBlend", (int)UnityEngine.Rendering.BlendMode.OneMinusSrcAlpha);
            green.SetInt("_ZWrite", 0);
            green.DisableKeyword("_ALPHATEST_ON");
            green.EnableKeyword("_ALPHABLEND_ON");
            green.DisableKeyword("_ALPHAPREMULTIPLY_ON");
            green.renderQueue = 3000;
            AssetDatabase.CreateAsset(green, "Assets/Materials/TransparentGreen.mat");

            // Stone
            Material stone = new Material(Shader.Find("Standard"));
            stone.color = new Color(0.5f, 0.5f, 0.5f);
            AssetDatabase.CreateAsset(stone, "Assets/Materials/Stone.mat");

            // Glow
            Material glow = new Material(Shader.Find("Standard"));
            glow.color = new Color(1, 1, 0);
            glow.EnableKeyword("_EMISSION");
            glow.SetColor("_EmissionColor", new Color(1, 1, 0) * 2f);
            AssetDatabase.CreateAsset(glow, "Assets/Materials/Glow.mat");
        }

        private static void CreateAvatarPrefab()
        {
            GameObject go = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            go.name = "Avatar";

            // Add Components
            Animator animator = go.AddComponent<Animator>();
            NavMeshAgent agent = go.AddComponent<NavMeshAgent>();
            AudioSource audioSource = go.AddComponent<AudioSource>();
            
            // Add Antigravity Scripts
            Avatar.AvatarController controller = go.AddComponent<Avatar.AvatarController>();
            Avatar.LipSyncController lipSync = go.AddComponent<Avatar.LipSyncController>();
            Avatar.EmotionController emotion = go.AddComponent<Avatar.EmotionController>();

            // God-Tier Linking
            controller.agent = agent;
            lipSync.audioSource = audioSource;
            emotion.animator = animator;

            string path = "Assets/Prefabs/Avatar.prefab";
            PrefabUtility.SaveAsPrefabAsset(go, path);
            GameObject.DestroyImmediate(go);
            Debug.Log("Created & Linked: " + path);
        }

        private static void CreateARPlacementIndicatorPrefab()
        {
            GameObject go = GameObject.CreatePrimitive(PrimitiveType.Plane);
            go.name = "ARPlacementIndicator";
            
            // Transform
            go.transform.rotation = Quaternion.Euler(0, 0, 0);
            go.transform.localScale = new Vector3(0.02f, 0.02f, 0.02f);

            // Assign Material
            Material green = AssetDatabase.LoadAssetAtPath<Material>("Assets/Materials/TransparentGreen.mat");
            if (green != null) go.GetComponent<MeshRenderer>().material = green;

            // Link Script
            go.AddComponent<AR.PlacementIndicator>();

            string path = "Assets/Prefabs/ARPlacementIndicator.prefab";
            PrefabUtility.SaveAsPrefabAsset(go, path);
            GameObject.DestroyImmediate(go);
            Debug.Log("Created: " + path);
        }

        private static void CreateUIPrefab()
        {
            GameObject root = new GameObject("UI_Canvas");
            Canvas canvas = root.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            root.AddComponent<CanvasScaler>();
            root.AddComponent<GraphicRaycaster>();
            UI.UIManager uiManager = root.AddComponent<UI.UIManager>();

            // Panel
            GameObject panelGo = new GameObject("MainPanel");
            panelGo.transform.SetParent(root.transform);
            RectTransform panelRect = panelGo.AddComponent<RectTransform>();
            panelRect.sizeDelta = new Vector2(400, 300);
            Image panelImg = panelGo.AddComponent<Image>();
            panelImg.color = new Color(0, 0, 0, 0.8f);

            // Input Field
            GameObject inputGo = new GameObject("InputField");
            inputGo.transform.SetParent(panelGo.transform);
            inputGo.AddComponent<RectTransform>();
            TMP_InputField tmpInput = inputGo.AddComponent<TMP_InputField>();
            inputGo.AddComponent<UI.InputHandler>().uiManager = uiManager;

            // Button (Search)
            GameObject buttonGo = new GameObject("SearchButton");
            buttonGo.transform.SetParent(panelGo.transform);
            buttonGo.AddComponent<RectTransform>();
            Button searchButton = buttonGo.AddComponent<Button>();
            searchButton.onClick.AddListener(uiManager.OnSearch);

            // Text (Result)
            GameObject resultGo = new GameObject("ResultText");
            resultGo.transform.SetParent(panelGo.transform);
            resultGo.AddComponent<RectTransform>();
            TextMeshProUGUI resultText = resultGo.AddComponent<TextMeshProUGUI>();

            // Loading UI
            GameObject loadingGo = new GameObject("LoadingPanel");
            loadingGo.transform.SetParent(root.transform);
            UI.LoadingUI loadingUI = loadingGo.AddComponent<UI.LoadingUI>();
            loadingUI.loadingPanel = loadingGo;
            loadingGo.SetActive(false);

            // God-Tier Linking
            uiManager.inputField = tmpInput;

            string path = "Assets/Prefabs/UI.prefab";
            PrefabUtility.SaveAsPrefabAsset(root, path);
            GameObject.DestroyImmediate(root);
            Debug.Log("Created & Linked: " + path);
        }

        private static void CreateVFXTemplate()
        {
            string vfxPath = "Assets/VFX/TimeTravelEffect.vfx";
            if (!File.Exists(vfxPath))
            {
                string content = "--- TIME TRAVEL EFFECT SPEC ---\n" +
                               "1. Particle System: Materialization dust.\n" +
                               "2. Smoke Effect: Ground-level build-up.\n" +
                               "3. Glow Effect: Core materialization light.\n" +
                               "--------------------------------";
                File.WriteAllText(vfxPath, content);
                AssetDatabase.ImportAsset(vfxPath);
            }
            Debug.Log("Created Placeholder: " + vfxPath);
        }
    }
}
