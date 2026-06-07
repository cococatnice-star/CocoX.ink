local UserInputService = game:GetService("UserInputService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local CoreGui = game:GetService("CoreGui")
local Workspace = game:GetService("Workspace")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local HttpService = game:GetService("HttpService")
local TextChatService = game:GetService("TextChatService")
local ContextActionService = game:GetService("ContextActionService")

local lp = Players.LocalPlayer
local ScreenGui = Instance.new("ScreenGui")
ScreenGui.Name = "CocoX_Official"
ScreenGui.Parent = CoreGui
ScreenGui.ResetOnSpawn = false

local COLORS = {
    MainBG = Color3.fromRGB(11, 14, 20),
    TabBG = Color3.fromRGB(15, 20, 28),
    Border = Color3.fromRGB(0, 170, 0),
    TextActive = Color3.fromRGB(0, 170, 0),
    TextInactive = Color3.fromRGB(140, 140, 140),
    RowBG = Color3.fromRGB(18, 24, 35)
}

local function create(class, props)
    local obj = Instance.new(class)
    for k, v in pairs(props) do 
        if k ~= "Parent" then 
            obj[k] = v 
        end 
    end
    obj.Parent = props.Parent
    return obj
end

local configFile = "CocoX_Hub_Duels_config.json"
local Config = {}
local ToggleStates = {}
local LockUIMove = false
local Keybinds = {}

local ToggleIcon, MainFrame, AntiRagdoll, SpeedCustomizer, XrayBase, NoAnim, PlayerESP, InfiniteJump, AutoPlay, AutoTp, BatAimbot, AutoSteal, WalkFling, NoPlayerCollision, AutoBat, AutoMedusa, Drop, ManualTp, Float, Taunt, SpeedVisual, Fov, TpDown, LaggerV2

local PLOT3_POS = Vector3.new(-476.7524719238281, 10.464664459228516, 7.107429504394531)
local PLOT7_POS = Vector3.new(-476.7524719238281, 10.464664459228516, 114.10742950439453)
local AUTOPLAY_PLOT3_POS = Vector3.new(-475.06, -7.00, 85.58)
local AUTOPLAY_PLOT7_POS = Vector3.new(-475.06, -7.00, 34.89)
local FINAL_POS1 = Vector3.new(-483.59, -5.04, 104.24)
local FINAL_POS2 = Vector3.new(-483.51, -5.10, 18.89)
local CHECKPOINT_A = Vector3.new(-472.60, -7.00, 57.52)
local CHECKPOINT_B1 = Vector3.new(-472.65, -7.00, 95.69)
local CHECKPOINT_B2 = Vector3.new(-471.76, -7.00, 26.22)
local TARGET_POS = Vector3.new(-9999, -6.50, 62.32)

local POSITION_1 = Vector3.new(-476.48, -6.28, 92.73)
local POSITION_2 = Vector3.new(-483.12, -4.95, 94.80)
local POSITION_R1 = Vector3.new(-476.16, -6.52, 25.62)
local POSITION_R2 = Vector3.new(-483.04, -5.09, 23.14)

Float = {Enabled = false, platform = nil, lockedHeight = nil, heartbeatConn = nil, characterConn = nil, gui = nil, btn = nil}
Taunt = {Enabled = false, gui = nil, btn = nil}
SpeedVisual = {Enabled = false, speedBB = nil, heartbeatConn = nil}
Fov = {Enabled = false, loopConn = nil}
TpDown = {Enabled = false, btn = nil, gui = nil}
AutoMedusa = {Enabled = false, medusaPart = nil, lastUse = 0, initialized = false}
InfiniteJump = {Enabled = true, jumpForce = 54, clampFallSpeed = 130}

local isMobile = UserInputService.TouchEnabled and not UserInputService.MouseEnabled

local function createSpeedVisual()
    local char = lp.Character or lp.CharacterAdded:Wait()
    local hrp = char:WaitForChild("HumanoidRootPart")
    if SpeedVisual.speedBB then SpeedVisual.speedBB:Destroy() end
    SpeedVisual.speedBB = Instance.new("BillboardGui")
    SpeedVisual.speedBB.Adornee = hrp
    SpeedVisual.speedBB.Size = UDim2.new(0,120,0,36)
    SpeedVisual.speedBB.StudsOffset = Vector3.new(0,4.5,0)
    SpeedVisual.speedBB.AlwaysOnTop = true
    SpeedVisual.speedBB.Parent = hrp
    local lbl = Instance.new("TextLabel")
    lbl.Size = UDim2.new(1,0,1,0)
    lbl.BackgroundTransparency = 1
    lbl.TextColor3 = Color3.new(1,1,1)
    lbl.TextStrokeTransparency = 0
    lbl.TextScaled = true
    lbl.Text = "Speed: 0"
    lbl.Parent = SpeedVisual.speedBB
end

local function enableSpeedVisual()
    if SpeedVisual.Enabled then return end
    SpeedVisual.Enabled = true
    if lp.Character then createSpeedVisual() end
    lp.CharacterAdded:Connect(function()
        task.wait(0.5)
        if SpeedVisual.Enabled then createSpeedVisual() end
    end)
    SpeedVisual.heartbeatConn = RunService.Heartbeat:Connect(function()
        if not SpeedVisual.Enabled then return end
        local char = lp.Character
        if not char then return end
        local hrp = char:FindFirstChild("HumanoidRootPart")
        if not hrp then return end
        if not SpeedVisual.speedBB or not SpeedVisual.speedBB.Parent then createSpeedVisual() end
        local lbl = SpeedVisual.speedBB and SpeedVisual.speedBB:FindFirstChildOfClass("TextLabel")
        if not lbl then return end
        local v = hrp.AssemblyLinearVelocity
        lbl.Text = "Speed: "..math.floor(Vector3.new(v.X,0,v.Z).Magnitude)
    end)
end

local function disableSpeedVisual()
    if not SpeedVisual.Enabled then return end
    SpeedVisual.Enabled = false
    if SpeedVisual.speedBB then SpeedVisual.speedBB:Destroy() end
    if SpeedVisual.heartbeatConn then SpeedVisual.heartbeatConn:Disconnect() end
end

local function enableFov()
    if Fov.Enabled then return end
    Fov.Enabled = true
    Fov.loopConn = RunService.Heartbeat:Connect(function()
        if not Fov.Enabled then return end
        local cam = workspace.CurrentCamera
        if cam then cam.FieldOfView = 120 end
    end)
end

local function disableFov()
    if not Fov.Enabled then return end
    Fov.Enabled = false
    if Fov.loopConn then Fov.loopConn:Disconnect() end
end

local function createTauntUI()
    Taunt.gui = Instance.new("ScreenGui")
    Taunt.gui.Name = "TauntUI"
    Taunt.gui.ResetOnSpawn = false
    Taunt.gui.Enabled = false
    Taunt.gui.Parent = CoreGui
    Taunt.btn = Instance.new("TextButton")
    Taunt.btn.Size = UDim2.new(0, 100, 0, 40)
    Taunt.btn.Position = UDim2.new(0.5, -50, 0.55, 0)
    Taunt.btn.Text = "Taunt"
    Taunt.btn.Font = Enum.Font.GothamBold
    Taunt.btn.TextSize = 14
    Taunt.btn.TextColor3 = Color3.new(1,1,1)
    Taunt.btn.BackgroundColor3 = Color3.fromRGB(0,200,0)
    Taunt.btn.AutoButtonColor = true
    Taunt.btn.Parent = Taunt.gui
    local uiCorner = Instance.new("UICorner")
    uiCorner.CornerRadius = UDim.new(0,8)
    uiCorner.Parent = Taunt.btn
    if Config.Positions and Config.Positions.TauntBtn then
        Taunt.btn.Position = UDim2.new(unpack(Config.Positions.TauntBtn))
    end
    local dragging, dragInput, dragStart, startPos
    local function update(input)
        local delta = input.Position - dragStart
        Taunt.btn.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + delta.X, startPos.Y.Scale, startPos.Y.Offset + delta.Y)
    end
    Taunt.btn.InputBegan:Connect(function(input)
        if LockUIMove then return end
        if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
            dragging = true
            dragStart = input.Position
            startPos = Taunt.btn.Position
            input.Changed:Connect(function()
                if input.UserInputState == Enum.UserInputState.End then dragging = false end
            end)
        end
    end)
    Taunt.btn.InputChanged:Connect(function(input)
        if input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch then dragInput = input end
    end)
    UserInputService.InputChanged:Connect(function(input)
        if input == dragInput and dragging then update(input) end
    end)
    Taunt.btn.MouseButton1Click:Connect(function()
        if not Taunt.Enabled then return end
        local channel = TextChatService.TextChannels:FindFirstChild("RBXGeneral")
        if channel then pcall(function() channel:SendAsync("/irsh On Top") end) end
        Taunt.btn.BackgroundColor3 = Color3.fromRGB(100,100,100)
        Taunt.btn.Text = "Sent!"
        task.wait(1)
        Taunt.btn.BackgroundColor3 = Color3.fromRGB(0,200,0)
        Taunt.btn.Text = "Taunt"
    end)
end

local function enableTaunt()
    if Taunt.Enabled then return end
    Taunt.Enabled = true
    if not Taunt.gui then createTauntUI() end
    Taunt.gui.Enabled = true
end

local function disableTaunt()
    if not Taunt.Enabled then return end
    Taunt.Enabled = false
    if Taunt.gui then Taunt.gui.Enabled = false end
end

local function createFloatUI()
    Float.gui = Instance.new("ScreenGui")
    Float.gui.Name = "FloatUI"
    Float.gui.ResetOnSpawn = false
    Float.gui.Enabled = false
    Float.gui.Parent = CoreGui
    Float.btn = Instance.new("TextButton")
    Float.btn.Size = UDim2.new(0,100,0,40)
    Float.btn.Position = UDim2.new(0.5,-50,0.6,0)
    Float.btn.Text = "Float: OFF"
    Float.btn.Font = Enum.Font.GothamBold
    Float.btn.TextSize = 14
    Float.btn.TextColor3 = Color3.new(1,1,1)
    Float.btn.BackgroundColor3 = Color3.fromRGB(0,160,200)
    Float.btn.AutoButtonColor = true
    Float.btn.Parent = Float.gui
    local uiCorner = Instance.new("UICorner")
    uiCorner.CornerRadius = UDim.new(0,8)
    uiCorner.Parent = Float.btn
    if Config.Positions and Config.Positions.FloatBtn then
        Float.btn.Position = UDim2.new(unpack(Config.Positions.FloatBtn))
    end
    local dragging, dragInput, dragStart, startPos
    local function update(input)
        local delta = input.Position - dragStart
        Float.btn.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + delta.X, startPos.Y.Scale, startPos.Y.Offset + delta.Y)
    end
    Float.btn.InputBegan:Connect(function(input)
        if LockUIMove then return end
        if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
            dragging = true
            dragStart = input.Position
            startPos = Float.btn.Position
            input.Changed:Connect(function()
                if input.UserInputState == Enum.UserInputState.End then dragging = false end
            end)
        end
    end)
    Float.btn.InputChanged:Connect(function(input)
        if input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch then dragInput = input end
    end)
    UserInputService.InputChanged:Connect(function(input)
        if input == dragInput and dragging then update(input) end
    end)
    Float.btn.MouseButton1Click:Connect(function()
        if not Float.Enabled then return end
        Float.Enabled = not Float.Enabled
        Float.btn.Text = Float.Enabled and "Float: ON" or "Float: OFF"
        if Float.Enabled then startFloat() else stopFloat() end
    end)
end

local floatConn = nil
local FLOAT_HEIGHT = 7
local floatTargetY = nil
local floatActive = false

local function startFloat()
    if floatActive then return end
    local c = lp.Character
    if not c then return end
    local r = c:FindFirstChild("HumanoidRootPart")
    if not r then return end
    floatTargetY = r.Position.Y + FLOAT_HEIGHT
    floatActive = true
    if floatConn then floatConn:Disconnect() end
    floatConn = RunService.Heartbeat:Connect(function()
        if not Float.Enabled or not floatActive then
            return
        end
        local char = lp.Character
        if not char then return end
        local root = char:FindFirstChild("HumanoidRootPart")
        if not root then return end
        root.AssemblyLinearVelocity = Vector3.new(root.AssemblyLinearVelocity.X, 0, root.AssemblyLinearVelocity.Z)
        local diff = floatTargetY - root.Position.Y
        if math.abs(diff) > 0.05 then
            root.AssemblyLinearVelocity = Vector3.new(root.AssemblyLinearVelocity.X, diff * 12, root.AssemblyLinearVelocity.Z)
        end
    end)
end

local function stopFloat()
    floatActive = false
    if floatConn then
        floatConn:Disconnect()
        floatConn = nil
    end
    local c = lp.Character
    if c then
        local r = c:FindFirstChild("HumanoidRootPart")
        if r then
            r.AssemblyLinearVelocity = Vector3.new(r.AssemblyLinearVelocity.X, -150, r.AssemblyLinearVelocity.Z)
        end
    end
end

local function enableFloat()
    if Float.Enabled then return end
    Float.Enabled = true
    if not Float.gui then createFloatUI() end
    Float.gui.Enabled = true
    if Float.btn then Float.btn.Text = "Float: ON" end
    startFloat()
end

local function disableFloat()
    if not Float.Enabled then return end
    Float.Enabled = false
    if Float.gui then Float.gui.Enabled = false end
    if Float.btn then Float.btn.Text = "Float: OFF" end
    stopFloat()
end

local function tpDownAction()
    local hrp = lp.Character and lp.Character:FindFirstChild("HumanoidRootPart")
    if hrp then
        local pos = hrp.Position
        hrp.CFrame = CFrame.new(pos.X, -6.84, pos.Z)
    end
end

local function createTpDownUI()
    TpDown.gui = Instance.new("ScreenGui")
    TpDown.gui.Name = "TpDownUI"
    TpDown.gui.ResetOnSpawn = false
    TpDown.gui.Enabled = false
    TpDown.gui.Parent = CoreGui
    TpDown.btn = Instance.new("TextButton")
    TpDown.btn.Size = UDim2.new(0,100,0,40)
    TpDown.btn.Position = UDim2.new(0.5,-50,0.65,0)
    TpDown.btn.Text = "Tp Down"
    TpDown.btn.Font = Enum.Font.GothamBold
    TpDown.btn.TextSize = 14
    TpDown.btn.TextColor3 = Color3.new(1,1,1)
    TpDown.btn.BackgroundColor3 = Color3.fromRGB(0,200,0)
    TpDown.btn.AutoButtonColor = true
    TpDown.btn.Parent = TpDown.gui
    local uiCorner = Instance.new("UICorner")
    uiCorner.CornerRadius = UDim.new(0,8)
    uiCorner.Parent = TpDown.btn
    if Config.Positions and Config.Positions.TpDownBtn then
        TpDown.btn.Position = UDim2.new(unpack(Config.Positions.TpDownBtn))
    end
    local dragging, dragInput, dragStart, startPos
    local function update(input)
        local delta = input.Position - dragStart
        TpDown.btn.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + delta.X, startPos.Y.Scale, startPos.Y.Offset + delta.Y)
    end
    TpDown.btn.InputBegan:Connect(function(input)
        if LockUIMove then return end
        if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
            dragging = true
            dragStart = input.Position
            startPos = TpDown.btn.Position
            input.Changed:Connect(function()
                if input.UserInputState == Enum.UserInputState.End then dragging = false end
            end)
        end
    end)
    TpDown.btn.InputChanged:Connect(function(input)
        if input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch then dragInput = input end
    end)
    UserInputService.InputChanged:Connect(function(input)
        if input == dragInput and dragging then update(input) end
    end)
    TpDown.btn.MouseButton1Click:Connect(function()
        tpDownAction()
    end)
end

local function enableTpDown()
    if TpDown.Enabled then return end
    TpDown.Enabled = true
    if not TpDown.gui then createTpDownUI() end
    TpDown.gui.Enabled = true
end

local function disableTpDown()
    if not TpDown.Enabled then return end
    TpDown.Enabled = false
    if TpDown.gui then TpDown.gui.Enabled = false end
end

local function initAutoMedusa()
    if AutoMedusa.initialized then return end
    AutoMedusa.initialized = true
    
    local MEDUSA_RADIUS = 10
    local SPAM_DELAY = 0.15
    
    local function createRadius()
        if AutoMedusa.medusaPart then AutoMedusa.medusaPart:Destroy() end
        AutoMedusa.medusaPart = Instance.new("Part")
        AutoMedusa.medusaPart.Name = "MedusaRadius"
        AutoMedusa.medusaPart.Anchored = true
        AutoMedusa.medusaPart.CanCollide = false
        AutoMedusa.medusaPart.Transparency = 1
        AutoMedusa.medusaPart.Material = Enum.Material.Neon
        AutoMedusa.medusaPart.Color = Color3.fromRGB(255, 0, 0)
        AutoMedusa.medusaPart.Shape = Enum.PartType.Cylinder
        AutoMedusa.medusaPart.Size = Vector3.new(0.05, MEDUSA_RADIUS*2, MEDUSA_RADIUS*2)
        AutoMedusa.medusaPart.Parent = workspace
    end
    
    local function isMedusaEquipped()
        local char = lp.Character
        if not char then return nil end
        for _, tool in ipairs(char:GetChildren()) do
            if tool:IsA("Tool") and tool.Name == "Medusa's Head" then
                return tool
            end
        end
        return nil
    end
    
    createRadius()
    
    RunService.RenderStepped:Connect(function()
        if not AutoMedusa.Enabled then
            if AutoMedusa.medusaPart then AutoMedusa.medusaPart.Transparency = 1 end
            return
        end
        if AutoMedusa.medusaPart then AutoMedusa.medusaPart.Transparency = 0.75 end
        local char = lp.Character
        if not char then return end
        local root = char:FindFirstChild("HumanoidRootPart")
        if not root then return end
        AutoMedusa.medusaPart.CFrame = CFrame.new(root.Position + Vector3.new(0, -2.5, 0)) * CFrame.Angles(0, 0, math.rad(90))
    end)
    
    RunService.Heartbeat:Connect(function()
        if not AutoMedusa.Enabled then return end
        local char = lp.Character
        if not char then return end
        local root = char:FindFirstChild("HumanoidRootPart")
        if not root then return end
        local tool = isMedusaEquipped()
        if not tool then return end
        if tick() - AutoMedusa.lastUse < SPAM_DELAY then return end
        for _, plr in ipairs(Players:GetPlayers()) do
            if plr ~= lp then
                local pChar = plr.Character
                local pRoot = pChar and pChar:FindFirstChild("HumanoidRootPart")
                if pRoot then
                    if (pRoot.Position - root.Position).Magnitude <= MEDUSA_RADIUS then
                        tool:Activate()
                        AutoMedusa.lastUse = tick()
                        break
                    end
                end
            end
        end
    end)
end

local function enableAutoMedusa()
    if AutoMedusa.Enabled then return end
    AutoMedusa.Enabled = true
    initAutoMedusa()
end

local function disableAutoMedusa()
    if not AutoMedusa.Enabled then return end
    AutoMedusa.Enabled = false
end

local function enableInfJump()
    if InfiniteJump.Enabled then return end
    InfiniteJump.Enabled = true
end

local function disableInfJump()
    if not InfiniteJump.Enabled then return end
    InfiniteJump.Enabled = false
end

UserInputService.JumpRequest:Connect(function()
    if not InfiniteJump.Enabled then return end
    local character = lp.Character
    local hrp = character and character:FindFirstChild("HumanoidRootPart")
    if not hrp then return end
    hrp.AssemblyLinearVelocity = Vector3.new(
        hrp.AssemblyLinearVelocity.X,
        InfiniteJump.jumpForce,
        hrp.AssemblyLinearVelocity.Z
    )
end)

RunService.Heartbeat:Connect(function()
    if not InfiniteJump.Enabled then return end
    local character = lp.Character
    local hrp = character and character:FindFirstChild("HumanoidRootPart")
    if not hrp then return end
    if hrp.AssemblyLinearVelocity.Y < -InfiniteJump.clampFallSpeed then
        hrp.AssemblyLinearVelocity = Vector3.new(
            hrp.AssemblyLinearVelocity.X,
            -InfiniteJump.clampFallSpeed,
            hrp.AssemblyLinearVelocity.Z
        )
    end
end)

local function saveConfig()
    local saveData = {Toggles = {}, Positions = {}, Speeds = {}, AutoSteal = {}, Keybinds = {}, Other = {}, Lagger = {}}
    for k, v in pairs(ToggleStates) do saveData.Toggles[k] = v end
    for k, v in pairs(Keybinds) do saveData.Keybinds[k] = v end
    if ToggleIcon then saveData.Positions.ToggleIcon = {ToggleIcon.Position.X.Scale, ToggleIcon.Position.X.Offset, ToggleIcon.Position.Y.Scale, ToggleIcon.Position.Y.Offset} end
    if MainFrame then saveData.Positions.MainFrame = {MainFrame.Position.X.Scale, MainFrame.Position.X.Offset, MainFrame.Position.Y.Scale, MainFrame.Position.Y.Offset} end
    if BatAimbot and BatAimbot.btn then saveData.Positions.BatAimbotBtn = {BatAimbot.btn.Position.X.Scale, BatAimbot.btn.Position.X.Offset, BatAimbot.btn.Position.Y.Scale, BatAimbot.btn.Position.Y.Offset} end
    if AutoPlay and AutoPlay.btn then saveData.Positions.AutoPlayBtn = {AutoPlay.btn.Position.X.Scale, AutoPlay.btn.Position.X.Offset, AutoPlay.btn.Position.Y.Scale, AutoPlay.btn.Position.Y.Offset} end
    if WalkFling and WalkFling.btn then saveData.Positions.WalkFlingBtn = {WalkFling.btn.Position.X.Scale, WalkFling.btn.Position.X.Offset, WalkFling.btn.Position.Y.Scale, WalkFling.btn.Position.Y.Offset} end
    if Drop and Drop.btn then saveData.Positions.DropBtn = {Drop.btn.Position.X.Scale, Drop.btn.Position.X.Offset, Drop.btn.Position.Y.Scale, Drop.btn.Position.Y.Offset} end
    if ManualTp and ManualTp.btn then saveData.Positions.ManualTpBtn = {ManualTp.btn.Position.X.Scale, ManualTp.btn.Position.X.Offset, ManualTp.btn.Position.Y.Scale, ManualTp.btn.Position.Y.Offset} end
    if Float and Float.btn then saveData.Positions.FloatBtn = {Float.btn.Position.X.Scale, Float.btn.Position.X.Offset, Float.btn.Position.Y.Scale, Float.btn.Position.Y.Offset} end
    if Taunt and Taunt.btn then saveData.Positions.TauntBtn = {Taunt.btn.Position.X.Scale, Taunt.btn.Position.X.Offset, Taunt.btn.Position.Y.Scale, Taunt.btn.Position.Y.Offset} end
    if TpDown and TpDown.btn then saveData.Positions.TpDownBtn = {TpDown.btn.Position.X.Scale, TpDown.btn.Position.X.Offset, TpDown.btn.Position.Y.Scale, TpDown.btn.Position.Y.Offset} end
    if LaggerV2 and LaggerV2.btn then saveData.Positions.LaggerBtn = {LaggerV2.btn.Position.X.Scale, LaggerV2.btn.Position.X.Offset, LaggerV2.btn.Position.Y.Scale, LaggerV2.btn.Position.Y.Offset} end
    if SpeedCustomizer and SpeedCustomizer.SpeedUI and SpeedCustomizer.SpeedUI.MainFrame then saveData.Positions.SpeedFrame = {SpeedCustomizer.SpeedUI.MainFrame.Position.X.Scale, SpeedCustomizer.SpeedUI.MainFrame.Position.X.Offset, SpeedCustomizer.SpeedUI.MainFrame.Position.Y.Scale, SpeedCustomizer.SpeedUI.MainFrame.Position.Y.Offset} end
    if SpeedCustomizer then saveData.Speeds = {Speed = SpeedCustomizer.SpeedValue or 59.5, Steal = SpeedCustomizer.StealValue or 29.5} end
    if AutoSteal then saveData.AutoSteal = {Radius = AutoSteal.STEAL_RADIUS or 8, Duration = AutoSteal.STEAL_DURATION or 0.2} end
    if AntiRagdoll then saveData.Other.RagdollEnabled = AntiRagdoll.Enabled or false end
    if InfiniteJump then saveData.Other.JumpPower = InfiniteJump.jumpForce or 54 saveData.Other.JumpClamp = InfiniteJump.clampFallSpeed or 130 end
    if SpeedCustomizer then saveData.Other.SpeedEnabled = SpeedCustomizer.Enabled or false end
    if AutoPlay then saveData.Other.AutoPlayEnabled = AutoPlay.Enabled or false saveData.Other.AutoPlayActive = AutoPlay.Active or false saveData.Other.AutoPlayWasActive = AutoPlay.WasActive or false end
    if AutoTp then saveData.Other.AutoTpEnabled = AutoTp.Enabled or false end
    if BatAimbot then saveData.Other.BatAimbotEnabled = BatAimbot.Enabled or false saveData.Other.BatAimbotActive = BatAimbot.Active or false end
    if WalkFling then saveData.Other.WalkFlingEnabled = WalkFling.Enabled or false saveData.Other.WalkFlingActive = WalkFling.Active or false end
    if Drop then saveData.Other.DropEnabled = Drop.Enabled or false end
    if ManualTp then saveData.Other.ManualTpEnabled = ManualTp.Enabled or false end
    if Float then saveData.Other.FloatEnabled = Float.Enabled or false end
    if Taunt then saveData.Other.TauntEnabled = Taunt.Enabled or false end
    if SpeedVisual then saveData.Other.SpeedVisualEnabled = SpeedVisual.Enabled or false end
    if Fov then saveData.Other.FovEnabled = Fov.Enabled or false end
    if AutoSteal then saveData.Other.AutoStealEnabled = AutoSteal.Enabled or false end
    if NoPlayerCollision then saveData.Other.NoPlayerCollisionEnabled = NoPlayerCollision.Enabled or false end
    if AutoBat then saveData.Other.AutoBatEnabled = AutoBat.Enabled or false end
    if AutoMedusa then saveData.Other.AutoMedusaEnabled = AutoMedusa.Enabled or false end
    if LaggerV2 then
        saveData.Lagger.Enabled = LaggerV2.Enabled or false
        saveData.Lagger.Active = LaggerV2.Active or false
    end
    local data = HttpService:JSONEncode(saveData)
    writefile(configFile, data)
end

local function loadConfig()
    if isfile(configFile) then
        local data = readfile(configFile)
        Config = HttpService:JSONDecode(data)
        if Config.Toggles then for k, v in pairs(Config.Toggles) do ToggleStates[k] = v end end
        if Config.Keybinds then for k, v in pairs(Config.Keybinds) do Keybinds[k] = v end end
        if Config.Speeds and SpeedCustomizer then
            SpeedCustomizer.SpeedValue = Config.Speeds.Speed or 59.5
            SpeedCustomizer.StealValue = Config.Speeds.Steal or 29.5
        end
        if Config.AutoSteal and AutoSteal then
            AutoSteal.STEAL_RADIUS = Config.AutoSteal.Radius or 8
            AutoSteal.STEAL_DURATION = Config.AutoSteal.Duration or 0.2
        end
        if Config.Other then
            if Config.Other.JumpPower then InfiniteJump.jumpForce = Config.Other.JumpPower end
            if Config.Other.JumpClamp then InfiniteJump.clampFallSpeed = Config.Other.JumpClamp end
        end
        if Config.Lagger and LaggerV2 then
            LaggerV2.Enabled = Config.Lagger.Enabled or false
            LaggerV2.Active = Config.Lagger.Active or false
        end
    end
end

local function resetConfig()
    if isfile(configFile) then delfile(configFile) end
    Config = {}
    Keybinds = {}
    for k, _ in pairs(ToggleStates) do ToggleStates[k] = false end
    if SpeedCustomizer then
        SpeedCustomizer.SpeedValue = 59.5
        SpeedCustomizer.StealValue = 29.5
        SpeedCustomizer.Enabled = false
        if SpeedCustomizer.SpeedUI and SpeedCustomizer.SpeedUI.SpeedInput then SpeedCustomizer.SpeedUI.SpeedInput.Text = "59.5" end
        if SpeedCustomizer.SpeedUI and SpeedCustomizer.SpeedUI.StealInput then SpeedCustomizer.SpeedUI.StealInput.Text = "29.5" end
        if SpeedCustomizer.SpeedUI and SpeedCustomizer.SpeedUI.ToggleBtn then SpeedCustomizer.SpeedUI.ToggleBtn.Text = "OFF" end
        if SpeedCustomizer.SpeedUI and SpeedCustomizer.SpeedUI.Header then SpeedCustomizer.SpeedUI.Header.BackgroundColor3 = Color3.fromRGB(150,30,30) end
    end
    if AutoSteal then AutoSteal.STEAL_RADIUS = 8 AutoSteal.STEAL_DURATION = 0.2 end
    LockUIMove = false
    for _, page in pairs(Pages) do
        for _, row in ipairs(page:GetChildren()) do
            if row:IsA("Frame") then
                local label = row:FindFirstChild("TextLabel")
                if label then
                    local tglBg = row:FindFirstChild("Frame")
                    if tglBg then
                        local circle = tglBg:FindFirstChild("Frame")
                        if circle then
                            tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                            circle.Position = UDim2.new(0.1,0,0.1,0)
                        end
                    end
                    local statusLabel = nil
                    for _, child in ipairs(row:GetChildren()) do
                        if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                    end
                    if statusLabel then statusLabel.Text = "OFF" end
                end
            end
        end
    end
    if BatAimbot and BatAimbot.gui then BatAimbot.gui.Enabled = false BatAimbot.Active = false BatAimbot.Enabled = false end
    if AutoPlay and AutoPlay.gui then AutoPlay.gui.Enabled = false AutoPlay.Active = false AutoPlay.Enabled = false end
    if WalkFling and WalkFling.gui then WalkFling.gui.Enabled = false WalkFling.Active = false WalkFling.Enabled = false end
    if Drop and Drop.gui then Drop.gui.Enabled = false Drop.Enabled = false end
    if ManualTp and ManualTp.gui then ManualTp.gui.Enabled = false ManualTp.Enabled = false end
    if Float and Float.gui then Float.gui.Enabled = false Float.Enabled = false end
    if Taunt and Taunt.gui then Taunt.gui.Enabled = false Taunt.Enabled = false end
    if LaggerV2 and LaggerV2.gui then LaggerV2.gui.Enabled = false LaggerV2.Enabled = false LaggerV2.Active = false end
    saveConfig()
end

loadConfig()

ToggleIcon = create("TextButton", {
    Size = UDim2.new(0,45,0,45), Position = UDim2.new(0.05,0,0.2,0),
    BackgroundColor3 = COLORS.MainBG, Text = "☘️", TextColor3 = COLORS.Border,
    Font = "GothamBold", TextSize = 20, Parent = ScreenGui
})
create("UICorner", {CornerRadius = UDim.new(0,8), Parent = ToggleIcon})
create("UIStroke", {Color = COLORS.Border, Thickness = 1.5, Parent = ToggleIcon})
if Config.Positions and Config.Positions.ToggleIcon then ToggleIcon.Position = UDim2.new(unpack(Config.Positions.ToggleIcon)) end

MainFrame = create("Frame", {
    Size = UDim2.new(0,380,0,480), Position = UDim2.new(0.5,-190,0.5,-240),
    BackgroundColor3 = COLORS.MainBG, BackgroundTransparency = 0.2, Visible = false, Parent = ScreenGui
})
create("UICorner", {CornerRadius = UDim.new(0,12), Parent = MainFrame})
create("UIStroke", {Color = COLORS.Border, Thickness = 2, Parent = MainFrame})
if Config.Positions and Config.Positions.MainFrame then MainFrame.Position = UDim2.new(unpack(Config.Positions.MainFrame)) end

local Header = create("Frame", {Size = UDim2.new(1,0,0,45), BackgroundTransparency = 1, Parent = MainFrame})
create("TextLabel", {
    Text = "CocoX Hub", TextColor3 = COLORS.Border, Font = "GothamBold", TextSize = 18,
    Size = UDim2.new(0.5,0,1,0), Position = UDim2.new(0.05,0,0,0),
    BackgroundTransparency = 1, TextXAlignment = "Left", Parent = Header
})

local TabContainer = create("Frame", {
    Size = UDim2.new(0.92,0,0,30), Position = UDim2.new(0.04,0,0.11,0),
    BackgroundColor3 = COLORS.TabBG, Parent = MainFrame
})
create("UICorner", {CornerRadius = UDim.new(0,6), Parent = TabContainer})
local TabList = create("UIListLayout", {FillDirection = "Horizontal", HorizontalAlignment = "Center", Parent = TabContainer})

local PageContainer = create("Frame", {
    Size = UDim2.new(1,0,0.78,0), Position = UDim2.new(0,0,0.2,0),
    BackgroundTransparency = 1, Parent = MainFrame
})

local Pages = {}
local TabButtons = {}

local function CreatePage(name)
    local Page = create("ScrollingFrame", {
        Size = UDim2.new(1,0,1,0), BackgroundTransparency = 1, Visible = false,
        ScrollBarThickness = 0, AutomaticCanvasSize = "Y", Parent = PageContainer
    })
    create("UIListLayout", {HorizontalAlignment = "Center", Padding = UDim.new(0,8), Parent = Page})
    Pages[name] = Page
    local TabBtn = create("TextButton", {
        Size = UDim2.new(0.2,0,1,0), BackgroundTransparency = 1,
        Text = name, TextColor3 = COLORS.TextInactive, Font = "GothamBold", TextSize = 10,
        Parent = TabContainer
    })
    TabBtn.MouseButton1Click:Connect(function()
        for _, p in pairs(Pages) do p.Visible = false end
        for _, b in pairs(TabButtons) do b.TextColor3 = COLORS.TextInactive end
        Page.Visible = true
        TabBtn.TextColor3 = COLORS.TextActive
    end)
    TabButtons[name] = TabBtn
end

local function AddToggle(pageName, labelText, default, callback)
    default = (Config.Toggles and Config.Toggles[labelText] ~= nil) and Config.Toggles[labelText] or default
    ToggleStates[labelText] = default
    local Row = create("Frame", {
        Size = UDim2.new(0.92,0,0,50), BackgroundColor3 = COLORS.RowBG,
        BackgroundTransparency = 0.5, Parent = Pages[pageName]
    })
    create("UICorner", {CornerRadius = UDim.new(0,8), Parent = Row})
    create("UIStroke", {Color = COLORS.Border, Thickness = 1, Transparency = 0.8, Parent = Row})
    create("TextLabel", {
        Text = labelText, Size = UDim2.new(0.6,0,1,0), Position = UDim2.new(0.05,0,0,0),
        TextColor3 = Color3.new(1,1,1), Font = "GothamBold", TextSize = 13,
        BackgroundTransparency = 1, TextXAlignment = "Left", Parent = Row
    })
    local TglBg = create("Frame", {
        Size = UDim2.new(0,42,0,20), Position = UDim2.new(0.95,-42,0.5,-10),
        BackgroundColor3 = ToggleStates[labelText] and COLORS.Border or Color3.fromRGB(40,45,55), Parent = Row
    })
    create("UICorner", {CornerRadius = UDim.new(1,0), Parent = TglBg})
    local Circle = create("Frame", {
        Size = UDim2.new(0,16,0,16), Position = ToggleStates[labelText] and UDim2.new(0.55,0,0.1,0) or UDim2.new(0.1,0,0.1,0),
        BackgroundColor3 = Color3.new(1,1,1), Parent = TglBg
    })
    create("UICorner", {CornerRadius = UDim.new(1,0), Parent = Circle})
    local StatusLabel = create("TextLabel", {
        Size = UDim2.new(0,30,0,20), Position = UDim2.new(0.85,-35,0.5,-10),
        BackgroundTransparency = 1, Text = ToggleStates[labelText] and "ON" or "OFF",
        TextColor3 = COLORS.Border, Font = "GothamBold", TextSize = 12,
        TextXAlignment = "Right", Parent = Row
    })
    local Btn = create("TextButton", {Size = UDim2.new(1,0,1,0), BackgroundTransparency = 1, Text = "", Parent = Row})
    Btn.MouseButton1Click:Connect(function()
        ToggleStates[labelText] = not ToggleStates[labelText]
        local active = ToggleStates[labelText]
        TweenService:Create(TglBg, TweenInfo.new(0.2), {BackgroundColor3 = active and COLORS.Border or Color3.fromRGB(40,45,55)}):Play()
        TweenService:Create(Circle, TweenInfo.new(0.2), {Position = active and UDim2.new(0.55,0,0.1,0) or UDim2.new(0.1,0,0.1,0)}):Play()
        StatusLabel.Text = active and "ON" or "OFF"
        callback(active)
    end)
    callback(default)
end

local function AddToggleWithButton(pageName, labelText, default, callback)
    default = (Config.Toggles and Config.Toggles[labelText] ~= nil) and Config.Toggles[labelText] or default
    ToggleStates[labelText] = default
    local Row = create("Frame", {
        Size = UDim2.new(0.92,0,0,50), BackgroundColor3 = COLORS.RowBG,
        BackgroundTransparency = 0.5, Parent = Pages[pageName]
    })
    create("UICorner", {CornerRadius = UDim.new(0,8), Parent = Row})
    create("UIStroke", {Color = COLORS.Border, Thickness = 1, Transparency = 0.8, Parent = Row})
    create("TextLabel", {
        Text = labelText, Size = UDim2.new(0.6,0,1,0), Position = UDim2.new(0.05,0,0,0),
        TextColor3 = Color3.new(1,1,1), Font = "GothamBold", TextSize = 13,
        BackgroundTransparency = 1, TextXAlignment = "Left", Parent = Row
    })
    local TglBg = create("Frame", {
        Size = UDim2.new(0,42,0,20), Position = UDim2.new(0.95,-42,0.5,-10),
        BackgroundColor3 = ToggleStates[labelText] and COLORS.Border or Color3.fromRGB(40,45,55), Parent = Row
    })
    create("UICorner", {CornerRadius = UDim.new(1,0), Parent = TglBg})
    local Circle = create("Frame", {
        Size = UDim2.new(0,16,0,16), Position = ToggleStates[labelText] and UDim2.new(0.55,0,0.1,0) or UDim2.new(0.1,0,0.1,0),
        BackgroundColor3 = Color3.new(1,1,1), Parent = TglBg
    })
    create("UICorner", {CornerRadius = UDim.new(1,0), Parent = Circle})
    local StatusLabel = create("TextLabel", {
        Size = UDim2.new(0,30,0,20), Position = UDim2.new(0.85,-35,0.5,-10),
        BackgroundTransparency = 1, Text = ToggleStates[labelText] and "ON" or "OFF",
        TextColor3 = COLORS.Border, Font = "GothamBold", TextSize = 12,
        TextXAlignment = "Right", Parent = Row
    })
    local Btn = create("TextButton", {Size = UDim2.new(1,0,1,0), BackgroundTransparency = 1, Text = "", Parent = Row})
    Btn.MouseButton1Click:Connect(function()
        ToggleStates[labelText] = not ToggleStates[labelText]
        local active = ToggleStates[labelText]
        TweenService:Create(TglBg, TweenInfo.new(0.2), {BackgroundColor3 = active and COLORS.Border or Color3.fromRGB(40,45,55)}):Play()
        TweenService:Create(Circle, TweenInfo.new(0.2), {Position = active and UDim2.new(0.55,0,0.1,0) or UDim2.new(0.1,0,0.1,0)}):Play()
        StatusLabel.Text = active and "ON" or "OFF"
        callback(active)
    end)
    callback(default)
end

local function AddButton(pageName, labelText, callback)
    local Row = create("Frame", {
        Size = UDim2.new(0.92,0,0,50), BackgroundColor3 = COLORS.RowBG,
        BackgroundTransparency = 0.5, Parent = Pages[pageName]
    })
    create("UICorner", {CornerRadius = UDim.new(0,8), Parent = Row})
    create("UIStroke", {Color = COLORS.Border, Thickness = 1, Transparency = 0.8, Parent = Row})
    create("TextLabel", {
        Text = labelText, Size = UDim2.new(0.6,0,1,0), Position = UDim2.new(0.05,0,0,0),
        TextColor3 = Color3.new(1,1,1), Font = "GothamBold", TextSize = 13,
        BackgroundTransparency = 1, TextXAlignment = "Left", Parent = Row
    })
    local Btn = create("TextButton", {
        Size = UDim2.new(0,100,0,30), Position = UDim2.new(0.95,-110,0.5,-15),
        BackgroundColor3 = COLORS.Border, Text = labelText, TextColor3 = Color3.new(1,1,1),
        Font = "GothamBold", TextSize = 13, Parent = Row
    })
    create("UICorner", {CornerRadius = UDim.new(0,6), Parent = Btn})
    Btn.MouseButton1Click:Connect(function() callback(Btn) end)
end

local function AddInput(pageName, labelText, defaultValue, min, max, callback)
    local Row = create("Frame", {
        Size = UDim2.new(0.92,0,0,50), BackgroundColor3 = COLORS.RowBG,
        BackgroundTransparency = 0.5, Parent = Pages[pageName]
    })
    create("UICorner", {CornerRadius = UDim.new(0,8), Parent = Row})
    create("UIStroke", {Color = COLORS.Border, Thickness = 1, Transparency = 0.8, Parent = Row})
    create("TextLabel", {
        Text = labelText, Size = UDim2.new(0.5,0,1,0), Position = UDim2.new(0.05,0,0,0),
        TextColor3 = Color3.new(1,1,1), Font = "GothamBold", TextSize = 13,
        BackgroundTransparency = 1, TextXAlignment = "Left", Parent = Row
    })
    local Box = create("TextBox", {
        Size = UDim2.new(0,70,0,30), Position = UDim2.new(0.95,-80,0.5,-15),
        BackgroundColor3 = Color3.fromRGB(30,35,40), Text = tostring(defaultValue),
        TextColor3 = Color3.new(1,1,1), Font = "GothamBold", TextSize = 13,
        ClearTextOnFocus = false, Parent = Row
    })
    create("UICorner", {CornerRadius = UDim.new(0,4), Parent = Box})
    Box.FocusLost:Connect(function()
        local num = tonumber(Box.Text)
        if num then
            num = math.clamp(num, min, max)
            Box.Text = tostring(num)
            callback(num)
        else
            Box.Text = tostring(defaultValue)
            callback(defaultValue)
        end
        saveConfig()
    end)
end

local function AddKeybind(pageName, labelText, actionName, defaultKey)
    local key = Keybinds[actionName] or defaultKey
    local Row = create("Frame", {
        Size = UDim2.new(0.92,0,0,50), BackgroundColor3 = COLORS.RowBG,
        BackgroundTransparency = 0.5, Parent = Pages[pageName]
    })
    create("UICorner", {CornerRadius = UDim.new(0,8), Parent = Row})
    create("UIStroke", {Color = COLORS.Border, Thickness = 1, Transparency = 0.8, Parent = Row})
    create("TextLabel", {
        Text = labelText, Size = UDim2.new(0.5,0,1,0), Position = UDim2.new(0.05,0,0,0),
        TextColor3 = Color3.new(1,1,1), Font = "GothamBold", TextSize = 13,
        BackgroundTransparency = 1, TextXAlignment = "Left", Parent = Row
    })
    local KeyButton = create("TextButton", {
        Size = UDim2.new(0,80,0,30), Position = UDim2.new(0.95,-90,0.5,-15),
        BackgroundColor3 = Color3.fromRGB(30,35,40), Text = tostring(key),
        TextColor3 = Color3.new(1,1,1), Font = "GothamBold", TextSize = 13,
        Parent = Row
    })
    create("UICorner", {CornerRadius = UDim.new(0,4), Parent = KeyButton})
    local listening = false
    KeyButton.MouseButton1Click:Connect(function()
        if listening then return end
        listening = true
        KeyButton.Text = "..."
        KeyButton.BackgroundColor3 = Color3.fromRGB(50,55,60)
        local inputConn
        inputConn = UserInputService.InputBegan:Connect(function(input, gameProcessed)
            if gameProcessed then return end
            local keyCode = input.KeyCode
            if keyCode ~= Enum.KeyCode.Unknown then
                local keyName = tostring(keyCode):gsub("Enum.KeyCode.", "")
                Keybinds[actionName] = keyName
                KeyButton.Text = keyName
                saveConfig()
                ContextActionService:BindAction(actionName, function(actionName, inputState, inputObject)
                    if inputState == Enum.UserInputState.Begin then
                        if actionName == "ToggleLock" and BatAimbot then
                            if AutoPlay.Enabled and AutoPlay.Active then
                                AutoPlay.Active = false
                                if AutoPlay.btn then AutoPlay.btn.Text = "AutoPlay: OFF" end
                                cleanupLook()
                                for _, row in pairs(Pages["Protect"]:GetChildren()) do
                                    if row:IsA("Frame") then
                                        local label = row:FindFirstChild("TextLabel")
                                        if label and label.Text == "Auto Play" then
                                            local tglBg = row:FindFirstChild("Frame")
                                            if tglBg then
                                                local circle = tglBg:FindFirstChild("Frame")
                                                if circle then
                                                    tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                                    circle.Position = UDim2.new(0.1,0,0.1,0)
                                                end
                                            end
                                            local statusLabel = nil
                                            for _, child in ipairs(row:GetChildren()) do
                                                if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                                            end
                                            if statusLabel then statusLabel.Text = "OFF" end
                                            break
                                        end
                                    end
                                end
                            end
                            BatAimbot.Active = not BatAimbot.Active
                            if BatAimbot.btn then BatAimbot.btn.Text = BatAimbot.Active and "Lock: ON" or "Lock: OFF" end
                            if BatAimbot.Active then
                                setupAimbot()
                            else
                                cleanupAimbot()
                            end
                        elseif actionName == "ToggleAutoPlay" and AutoPlay then
                            if BatAimbot.Enabled and BatAimbot.Active then
                                BatAimbot.Active = false
                                if BatAimbot.btn then BatAimbot.btn.Text = "Lock: OFF" end
                                cleanupAimbot()
                                for _, row in pairs(Pages["Combat"]:GetChildren()) do
                                    if row:IsA("Frame") then
                                        local label = row:FindFirstChild("TextLabel")
                                        if label and label.Text == "Lock" then
                                            local tglBg = row:FindFirstChild("Frame")
                                            if tglBg then
                                                local circle = tglBg:FindFirstChild("Frame")
                                                if circle then
                                                    tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                                    circle.Position = UDim2.new(0.1,0,0.1,0)
                                                end
                                            end
                                            local statusLabel = nil
                                            for _, child in ipairs(row:GetChildren()) do
                                                if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                                            end
                                            if statusLabel then statusLabel.Text = "OFF" end
                                            break
                                        end
                                    end
                                end
                            end
                            AutoPlay.Active = not AutoPlay.Active
                            if AutoPlay.btn then AutoPlay.btn.Text = AutoPlay.Active and "AutoPlay: ON" or "AutoPlay: OFF" end
                            if AutoPlay.Active then
                                AutoPlay.currentWaypoints = nil
                                AutoPlay.currentWaypointIndex = 1
                                setupLook()
                            else
                                cleanupLook()
                            end
                        elseif actionName == "Drop" and Drop then
                            if BatAimbot.Enabled and BatAimbot.Active then
                                BatAimbot.Active = false
                                if BatAimbot.btn then BatAimbot.btn.Text = "Lock: OFF" end
                                cleanupAimbot()
                                for _, row in pairs(Pages["Combat"]:GetChildren()) do
                                    if row:IsA("Frame") then
                                        local label = row:FindFirstChild("TextLabel")
                                        if label and label.Text == "Lock" then
                                            local tglBg = row:FindFirstChild("Frame")
                                            if tglBg then
                                                local circle = tglBg:FindFirstChild("Frame")
                                                if circle then
                                                    tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                                    circle.Position = UDim2.new(0.1,0,0.1,0)
                                                end
                                            end
                                            local statusLabel = nil
                                            for _, child in ipairs(row:GetChildren()) do
                                                if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                                            end
                                            if statusLabel then statusLabel.Text = "OFF" end
                                            break
                                        end
                                    end
                                end
                            end
                            if AutoPlay.Enabled and AutoPlay.Active then
                                AutoPlay.Active = false
                                if AutoPlay.btn then AutoPlay.btn.Text = "AutoPlay: OFF" end
                                cleanupLook()
                                for _, row in pairs(Pages["Protect"]:GetChildren()) do
                                    if row:IsA("Frame") then
                                        local label = row:FindFirstChild("TextLabel")
                                        if label and label.Text == "Auto Play" then
                                            local tglBg = row:FindFirstChild("Frame")
                                            if tglBg then
                                                local circle = tglBg:FindFirstChild("Frame")
                                                if circle then
                                                    tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                                    circle.Position = UDim2.new(0.1,0,0.1,0)
                                                end
                                            end
                                            local statusLabel = nil
                                            for _, child in ipairs(row:GetChildren()) do
                                                if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                                            end
                                            if statusLabel then statusLabel.Text = "OFF" end
                                            break
                                        end
                                    end
                                end
                            end
                            local _wfConns = {}
                            local _wfActive = false
                            local player = lp
                            local function startWalkFling()
                                _wfActive = true
                                table.insert(_wfConns, RunService.Stepped:Connect(function()
                                    if not _wfActive then return end
                                    for _, p in ipairs(Players:GetPlayers()) do
                                        if p ~= player and p.Character then
                                            for _, part in ipairs(p.Character:GetChildren()) do
                                                if part:IsA("BasePart") then part.CanCollide = false end
                                            end
                                        end
                                    end
                                end))
                                local co = coroutine.create(function()
                                    while _wfActive do
                                        RunService.Heartbeat:Wait()
                                        local char = player.Character
                                        local root = char and char:FindFirstChild("HumanoidRootPart")
                                        if not root then RunService.Heartbeat:Wait() continue end
                                        local vel = root.Velocity
                                        root.Velocity = vel * 10000 + Vector3.new(0,10000,0)
                                        RunService.RenderStepped:Wait()
                                        if root and root.Parent then root.Velocity = vel end
                                        RunService.Stepped:Wait()
                                        if root and root.Parent then root.Velocity = vel + Vector3.new(0,0.1,0) end
                                    end
                                end)
                                coroutine.resume(co)
                                table.insert(_wfConns, co)
                            end
                            local function stopWalkFling()
                                _wfActive = false
                                for _, c in ipairs(_wfConns) do
                                    if typeof(c) == "RBXScriptConnection" then c:Disconnect()
                                    elseif typeof(c) == "thread" then pcall(task.cancel, c) end
                                end
                                _wfConns = {}
                            end
                            startWalkFling()
                            task.delay(0.4, stopWalkFling)
                        elseif actionName == "ManualTP" and ManualTp then
                            local plot = getMyPlot()
                            if plot == 3 then
                                local hrp = lp.Character and lp.Character:FindFirstChild("HumanoidRootPart")
                                if hrp then
                                    hrp.CFrame = CFrame.new(CHECKPOINT_A)
                                    task.wait(0.1)
                                    hrp.CFrame = CFrame.new(CHECKPOINT_B1)
                                    task.wait(0.1)
                                    hrp.CFrame = CFrame.new(FINAL_POS1)
                                end
                            elseif plot == 7 then
                                local hrp = lp.Character and lp.Character:FindFirstChild("HumanoidRootPart")
                                if hrp then
                                    hrp.CFrame = CFrame.new(CHECKPOINT_A)
                                    task.wait(0.1)
                                    hrp.CFrame = CFrame.new(CHECKPOINT_B2)
                                    task.wait(0.1)
                                    hrp.CFrame = CFrame.new(FINAL_POS2)
                                end
                            end
                        elseif actionName == "Taunt" and Taunt then
                            local channel = TextChatService.TextChannels:FindFirstChild("RBXGeneral")
                            if channel then pcall(function() channel:SendAsync("/irsh On Top") end) end
                        elseif actionName == "Float" and Float then
                            if not Float.Enabled then return end
                            Float.Enabled = not Float.Enabled
                            if Float.btn then Float.btn.Text = Float.Enabled and "Float: ON" or "Float: OFF" end
                            if Float.Enabled then startFloat() else stopFloat() end
                        elseif actionName == "TpDown" and TpDown then
                            tpDownAction()
                        end
                    end
                end, false, keyCode)
                listening = false
                inputConn:Disconnect()
            end
        end)
        task.wait(3)
        if listening then
            listening = false
            KeyButton.Text = tostring(Keybinds[actionName] or defaultKey)
            KeyButton.BackgroundColor3 = Color3.fromRGB(30,35,40)
            if inputConn then inputConn:Disconnect() end
        end
    end)
    ContextActionService:BindAction(actionName, function(actionName, inputState, inputObject)
        if inputState == Enum.UserInputState.Begin then
            if actionName == "ToggleLock" and BatAimbot then
                if AutoPlay.Enabled and AutoPlay.Active then
                    AutoPlay.Active = false
                    if AutoPlay.btn then AutoPlay.btn.Text = "AutoPlay: OFF" end
                    cleanupLook()
                    for _, row in pairs(Pages["Protect"]:GetChildren()) do
                        if row:IsA("Frame") then
                            local label = row:FindFirstChild("TextLabel")
                            if label and label.Text == "Auto Play" then
                                local tglBg = row:FindFirstChild("Frame")
                                if tglBg then
                                    local circle = tglBg:FindFirstChild("Frame")
                                    if circle then
                                        tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                        circle.Position = UDim2.new(0.1,0,0.1,0)
                                    end
                                end
                                local statusLabel = nil
                                for _, child in ipairs(row:GetChildren()) do
                                    if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                                end
                                if statusLabel then statusLabel.Text = "OFF" end
                                break
                            end
                        end
                    end
                end
                BatAimbot.Active = not BatAimbot.Active
                if BatAimbot.btn then BatAimbot.btn.Text = BatAimbot.Active and "Lock: ON" or "Lock: OFF" end
                if BatAimbot.Active then
                    setupAimbot()
                else
                    cleanupAimbot()
                end
            elseif actionName == "ToggleAutoPlay" and AutoPlay then
                if BatAimbot.Enabled and BatAimbot.Active then
                    BatAimbot.Active = false
                    if BatAimbot.btn then BatAimbot.btn.Text = "Lock: OFF" end
                    cleanupAimbot()
                    for _, row in pairs(Pages["Combat"]:GetChildren()) do
                        if row:IsA("Frame") then
                            local label = row:FindFirstChild("TextLabel")
                            if label and label.Text == "Lock" then
                                local tglBg = row:FindFirstChild("Frame")
                                if tglBg then
                                    local circle = tglBg:FindFirstChild("Frame")
                                    if circle then
                                        tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                        circle.Position = UDim2.new(0.1,0,0.1,0)
                                    end
                                end
                                local statusLabel = nil
                                for _, child in ipairs(row:GetChildren()) do
                                    if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                                end
                                if statusLabel then statusLabel.Text = "OFF" end
                                break
                            end
                        end
                    end
                end
                AutoPlay.Active = not AutoPlay.Active
                if AutoPlay.btn then AutoPlay.btn.Text = AutoPlay.Active and "AutoPlay: ON" or "AutoPlay: OFF" end
                if AutoPlay.Active then
                    AutoPlay.currentWaypoints = nil
                    AutoPlay.currentWaypointIndex = 1
                    setupLook()
                else
                    cleanupLook()
                end
            elseif actionName == "Drop" and Drop then
                if BatAimbot.Enabled and BatAimbot.Active then
                    BatAimbot.Active = false
                    if BatAimbot.btn then BatAimbot.btn.Text = "Lock: OFF" end
                    cleanupAimbot()
                    for _, row in pairs(Pages["Combat"]:GetChildren()) do
                        if row:IsA("Frame") then
                            local label = row:FindFirstChild("TextLabel")
                            if label and label.Text == "Lock" then
                                local tglBg = row:FindFirstChild("Frame")
                                if tglBg then
                                    local circle = tglBg:FindFirstChild("Frame")
                                    if circle then
                                        tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                        circle.Position = UDim2.new(0.1,0,0.1,0)
                                    end
                                end
                                local statusLabel = nil
                                for _, child in ipairs(row:GetChildren()) do
                                    if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                                end
                                if statusLabel then statusLabel.Text = "OFF" end
                                break
                            end
                        end
                    end
                end
                if AutoPlay.Enabled and AutoPlay.Active then
                    AutoPlay.Active = false
                    if AutoPlay.btn then AutoPlay.btn.Text = "AutoPlay: OFF" end
                    cleanupLook()
                    for _, row in pairs(Pages["Protect"]:GetChildren()) do
                        if row:IsA("Frame") then
                            local label = row:FindFirstChild("TextLabel")
                            if label and label.Text == "Auto Play" then
                                local tglBg = row:FindFirstChild("Frame")
                                if tglBg then
                                    local circle = tglBg:FindFirstChild("Frame")
                                    if circle then
                                        tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                        circle.Position = UDim2.new(0.1,0,0.1,0)
                                    end
                                end
                                local statusLabel = nil
                                for _, child in ipairs(row:GetChildren()) do
                                    if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                                end
                                if statusLabel then statusLabel.Text = "OFF" end
                                break
                            end
                        end
                    end
                end
                local _wfConns = {}
                local _wfActive = false
                local player = lp
                local function startWalkFling()
                    _wfActive = true
                    table.insert(_wfConns, RunService.Stepped:Connect(function()
                        if not _wfActive then return end
                        for _, p in ipairs(Players:GetPlayers()) do
                            if p ~= player and p.Character then
                                for _, part in ipairs(p.Character:GetChildren()) do
                                    if part:IsA("BasePart") then part.CanCollide = false end
                                end
                            end
                        end
                    end))
                    local co = coroutine.create(function()
                        while _wfActive do
                            RunService.Heartbeat:Wait()
                            local char = player.Character
                            local root = char and char:FindFirstChild("HumanoidRootPart")
                            if not root then RunService.Heartbeat:Wait() continue end
                            local vel = root.Velocity
                            root.Velocity = vel * 10000 + Vector3.new(0,10000,0)
                            RunService.RenderStepped:Wait()
                            if root and root.Parent then root.Velocity = vel end
                            RunService.Stepped:Wait()
                            if root and root.Parent then root.Velocity = vel + Vector3.new(0,0.1,0) end
                        end
                    end)
                    coroutine.resume(co)
                    table.insert(_wfConns, co)
                end
                local function stopWalkFling()
                    _wfActive = false
                    for _, c in ipairs(_wfConns) do
                        if typeof(c) == "RBXScriptConnection" then c:Disconnect()
                        elseif typeof(c) == "thread" then pcall(task.cancel, c) end
                    end
                    _wfConns = {}
                end
                startWalkFling()
                task.delay(0.4, stopWalkFling)
            elseif actionName == "ManualTP" and ManualTp then
                local plot = getMyPlot()
                if plot == 3 then
                    local hrp = lp.Character and lp.Character:FindFirstChild("HumanoidRootPart")
                    if hrp then
                        hrp.CFrame = CFrame.new(CHECKPOINT_A)
                        task.wait(0.1)
                        hrp.CFrame = CFrame.new(CHECKPOINT_B1)
                        task.wait(0.1)
                        hrp.CFrame = CFrame.new(FINAL_POS1)
                    end
                elseif plot == 7 then
                    local hrp = lp.Character and lp.Character:FindFirstChild("HumanoidRootPart")
                    if hrp then
                        hrp.CFrame = CFrame.new(CHECKPOINT_A)
                        task.wait(0.1)
                        hrp.CFrame = CFrame.new(CHECKPOINT_B2)
                        task.wait(0.1)
                        hrp.CFrame = CFrame.new(FINAL_POS2)
                    end
                end
            elseif actionName == "Taunt" and Taunt then
                local channel = TextChatService.TextChannels:FindFirstChild("RBXGeneral")
                if channel then pcall(function() channel:SendAsync("/irsh On Top") end) end
            elseif actionName == "Float" and Float then
                if not Float.Enabled then return end
                Float.Enabled = not Float.Enabled
                if Float.btn then Float.btn.Text = Float.Enabled and "Float: ON" or "Float: OFF" end
                if Float.Enabled then startFloat() else stopFloat() end
            elseif actionName == "TpDown" and TpDown then
                tpDownAction()
            end
        end
    end, false, Keybinds[actionName] and Enum.KeyCode[Keybinds[actionName]] or Enum.KeyCode[defaultKey])
end

for _, tab in ipairs({"Combat", "Protect", "Visual", "Settings", "Keys"}) do CreatePage(tab) end
TabButtons["Combat"].TextColor3 = COLORS.TextActive
Pages["Combat"].Visible = true

ManualTp = {Enabled = false, gui = nil, btn = nil, scanConn = nil, currentPlot = nil}

local function getMyPlot()
    for plotNum, position in pairs({[3] = PLOT3_POS, [7] = PLOT7_POS}) do
        for _, obj in ipairs(workspace:GetDescendants()) do
            if obj:IsA("BasePart") and obj.Name == "PlotSign" then
                if (obj.Position - position).Magnitude < 5 then
                    for _, child in ipairs(obj:GetDescendants()) do
                        if child:IsA("SurfaceGui") then
                            for _, label in ipairs(child:GetDescendants()) do
                                if label:IsA("TextLabel") and label.Text ~= "" and (string.find(label.Text, lp.Name) or string.find(label.Text, lp.DisplayName)) then
                                    return plotNum
                                end
                            end
                        end
                    end
                end
            end
        end
    end
    return nil
end

local function createManualTPUI()
    ManualTp.gui = Instance.new("ScreenGui")
    ManualTp.gui.Name = "ManualTPUI"
    ManualTp.gui.ResetOnSpawn = false
    ManualTp.gui.Enabled = false
    ManualTp.gui.Parent = CoreGui
    ManualTp.btn = Instance.new("TextButton")
    ManualTp.btn.Size = UDim2.new(0,80,0,40)
    ManualTp.btn.Position = UDim2.new(0.5,-40,0.65,0)
    ManualTp.btn.Text = "TP"
    ManualTp.btn.Font = Enum.Font.GothamBold
    ManualTp.btn.TextSize = 18
    ManualTp.btn.TextColor3 = Color3.new(1,1,1)
    ManualTp.btn.BackgroundColor3 = Color3.fromRGB(0,120,200)
    ManualTp.btn.AutoButtonColor = true
    ManualTp.btn.Parent = ManualTp.gui
    local uiCorner = Instance.new("UICorner")
    uiCorner.CornerRadius = UDim.new(0,8)
    uiCorner.Parent = ManualTp.btn
    if Config.Positions and Config.Positions.ManualTpBtn then
        ManualTp.btn.Position = UDim2.new(unpack(Config.Positions.ManualTpBtn))
    end
    local dragging, dragInput, dragStart, startPos
    local function update(input)
        local delta = input.Position - dragStart
        ManualTp.btn.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + delta.X, startPos.Y.Scale, startPos.Y.Offset + delta.Y)
    end
    ManualTp.btn.InputBegan:Connect(function(input)
        if LockUIMove then return end
        if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
            dragging = true
            dragStart = input.Position
            startPos = ManualTp.btn.Position
            input.Changed:Connect(function()
                if input.UserInputState == Enum.UserInputState.End then dragging = false end
            end)
        end
    end)
    ManualTp.btn.InputChanged:Connect(function(input)
        if input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch then dragInput = input end
    end)
    UserInputService.InputChanged:Connect(function(input)
        if input == dragInput and dragging then update(input) end
    end)
    ManualTp.btn.MouseButton1Click:Connect(function()
        local plot = getMyPlot()
        if not plot then return end
        local char = lp.Character
        if not char then return end
        local hrp = char:FindFirstChild("HumanoidRootPart")
        if not hrp then return end
        if plot == 3 then
            hrp.AssemblyLinearVelocity = Vector3.new(0,0,0)
            hrp.CFrame = CFrame.new(CHECKPOINT_A)
            task.wait(0.1)
            hrp.CFrame = CFrame.new(CHECKPOINT_B1)
            task.wait(0.1)
            hrp.CFrame = CFrame.new(FINAL_POS1)
        elseif plot == 7 then
            hrp.AssemblyLinearVelocity = Vector3.new(0,0,0)
            hrp.CFrame = CFrame.new(CHECKPOINT_A)
            task.wait(0.1)
            hrp.CFrame = CFrame.new(CHECKPOINT_B2)
            task.wait(0.1)
            hrp.CFrame = CFrame.new(FINAL_POS2)
        end
    end)
end

local function enableManualTp()
    if ManualTp.Enabled then return end
    ManualTp.Enabled = true
    if not ManualTp.gui then createManualTPUI() end
    ManualTp.gui.Enabled = true
    if ManualTp.scanConn then ManualTp.scanConn:Disconnect() end
    ManualTp.scanConn = RunService.Heartbeat:Connect(function()
        if not ManualTp.Enabled then return end
        local currentTime = tick()
        if not ManualTp.lastScanTime or currentTime - ManualTp.lastScanTime >= 5 then
            ManualTp.lastScanTime = currentTime
            ManualTp.currentPlot = getMyPlot()
        end
    end)
end

local function disableManualTp()
    if not ManualTp.Enabled then return end
    ManualTp.Enabled = false
    if ManualTp.gui then ManualTp.gui.Enabled = false end
    if ManualTp.scanConn then ManualTp.scanConn:Disconnect() end
end

AntiRagdoll = {Enabled = false, heartbeatConn = nil}

local function enableAntiRagdoll()
    if AntiRagdoll.Enabled then return end
    AntiRagdoll.Enabled = true
    AntiRagdoll.heartbeatConn = RunService.Heartbeat:Connect(function()
        local char = lp.Character
        if not char then return end
        local root = char:FindFirstChild("HumanoidRootPart")
        local hum = char:FindFirstChildOfClass("Humanoid")
        if hum then
            local humState = hum:GetState()
            if humState == Enum.HumanoidStateType.Physics or humState == Enum.HumanoidStateType.Ragdoll or humState == Enum.HumanoidStateType.FallingDown then
                hum:ChangeState(Enum.HumanoidStateType.Running)
                workspace.CurrentCamera.CameraSubject = hum
                pcall(function()
                    if lp.Character then
                        local PlayerModule = lp.PlayerScripts:FindFirstChild("PlayerModule")
                        if PlayerModule then
                            local ControlModule = PlayerModule:FindFirstChild("ControlModule")
                            if ControlModule then
                                local Controls = require(ControlModule)
                                if Controls and Controls.Enable then Controls:Enable() end
                            end
                        end
                    end
                end)
                if root then
                    root.Velocity = Vector3.new(0,0,0)
                    root.RotVelocity = Vector3.new(0,0,0)
                end
            end
        end
        for _, obj in ipairs(char:GetDescendants()) do
            if obj:IsA("Motor6D") and obj.Enabled == false then obj.Enabled = true end
        end
    end)
end

local function disableAntiRagdoll()
    if not AntiRagdoll.Enabled then return end
    AntiRagdoll.Enabled = false
    if AntiRagdoll.heartbeatConn then AntiRagdoll.heartbeatConn:Disconnect() end
end

local AIMBOT_SPEED = 55

local _aimbotConns = {}
local _aimbotAttach = nil
local _aimbotLinVel = nil
local _aimbotAlign  = nil
local _aimbotCurrentTarget = nil

local function _getNearestEnemy(hrp)
    local nearest, minDist = nil, math.huge
    for _, p in ipairs(Players:GetPlayers()) do
        if p ~= lp and p.Character then
            local tHRP = p.Character:FindFirstChild("HumanoidRootPart")
            local tHum = p.Character:FindFirstChildOfClass("Humanoid")
            if tHRP and tHum and tHum.Health > 0 then
                local d = (tHRP.Position - hrp.Position).Magnitude
                if d < minDist then
                    nearest = tHRP
                    minDist = d
                end
            end
        end
    end
    return nearest
end

local function _buildAimbotForChar(char)
    if _aimbotConns.heartbeat then _aimbotConns.heartbeat:Disconnect() end
    if _aimbotAttach  then pcall(function() _aimbotAttach:Destroy()  end) end
    if _aimbotLinVel  then pcall(function() _aimbotLinVel:Destroy()  end) end
    if _aimbotAlign   then pcall(function() _aimbotAlign:Destroy()   end) end

    local hrp = char:WaitForChild("HumanoidRootPart")
    local hum = char:WaitForChild("Humanoid")

    _aimbotAttach = Instance.new("Attachment", hrp)

    _aimbotLinVel = Instance.new("LinearVelocity", hrp)
    _aimbotLinVel.Attachment0      = _aimbotAttach
    _aimbotLinVel.MaxForce         = 10000
    _aimbotLinVel.ForceLimitMode   = Enum.ForceLimitMode.PerAxis
    _aimbotLinVel.MaxAxesForce     = Vector3.new(10000, 10000, 10000)
    _aimbotLinVel.RelativeTo       = Enum.ActuatorRelativeTo.World
    _aimbotLinVel.Enabled          = false

    _aimbotAlign = Instance.new("AlignOrientation", hrp)
    _aimbotAlign.Attachment0  = _aimbotAttach
    _aimbotAlign.MaxTorque    = 10000
    _aimbotAlign.Responsiveness = 200
    _aimbotAlign.Enabled      = false

    _aimbotCurrentTarget = nil

    _aimbotConns.heartbeat = RunService.Heartbeat:Connect(function()
        if not BatAimbot or not BatAimbot.Enabled or not BatAimbot.Active then return end
        if AutoPlay and AutoPlay.Enabled and AutoPlay.Active then return end

        char = lp.Character
        if not char then return end
        hrp = char:FindFirstChild("HumanoidRootPart")
        hum = char:FindFirstChildOfClass("Humanoid")
        if not hrp or not hum then return end

        if _aimbotCurrentTarget and _aimbotCurrentTarget.Parent then
            local tHum = _aimbotCurrentTarget.Parent:FindFirstChildOfClass("Humanoid")
            if not tHum or tHum.Health <= 0 then _aimbotCurrentTarget = nil end
        else
            _aimbotCurrentTarget = nil
        end

        if not _aimbotCurrentTarget then
            _aimbotCurrentTarget = _getNearestEnemy(hrp)
        end

        if not _aimbotCurrentTarget then
            _aimbotLinVel.Enabled = false
            _aimbotAlign.Enabled  = false
            hum.AutoRotate = true
            return
        end

        hum.AutoRotate = false

        local enemyVel   = _aimbotCurrentTarget.AssemblyLinearVelocity
        local leadOffset = enemyVel * 0.2
        if leadOffset.Magnitude > 8 then
            leadOffset = leadOffset.Unit * 8
        end
        local targetPos = _aimbotCurrentTarget.Position + leadOffset
        local dir       = targetPos - hrp.Position

        _aimbotLinVel.Enabled = true
        _aimbotLinVel.VectorVelocity = dir.Magnitude > 0.1
            and Vector3.new(dir.Unit.X * AIMBOT_SPEED, dir.Unit.Y * AIMBOT_SPEED, dir.Unit.Z * AIMBOT_SPEED)
            or Vector3.zero

        local lookDir = Vector3.new(targetPos.X - hrp.Position.X, 0, targetPos.Z - hrp.Position.Z)
        if lookDir.Magnitude > 0.01 then
            _aimbotAlign.Enabled = true
            _aimbotAlign.CFrame  = CFrame.lookAt(hrp.Position, hrp.Position + lookDir)
        end
    end)
end

local function setupAimbot()
    local char = lp.Character or lp.CharacterAdded:Wait()
    _buildAimbotForChar(char)

    if _aimbotConns.charAdded then _aimbotConns.charAdded:Disconnect() end
    _aimbotConns.charAdded = lp.CharacterAdded:Connect(function(newChar)
        if BatAimbot and BatAimbot.Enabled and BatAimbot.Active then
            task.wait(0.5)
            _buildAimbotForChar(newChar)
        end
    end)
end

local function cleanupAimbot()
    if _aimbotConns.heartbeat then _aimbotConns.heartbeat:Disconnect() _aimbotConns.heartbeat = nil end
    if _aimbotConns.charAdded then _aimbotConns.charAdded:Disconnect() _aimbotConns.charAdded = nil end
    if _aimbotAttach  then pcall(function() _aimbotAttach:Destroy()  end) _aimbotAttach = nil end
    if _aimbotLinVel  then pcall(function() _aimbotLinVel:Destroy()  end) _aimbotLinVel = nil end
    if _aimbotAlign   then pcall(function() _aimbotAlign:Destroy()   end) _aimbotAlign  = nil end
    _aimbotCurrentTarget = nil
    local char = lp.Character
    if char then
        local hum = char:FindFirstChildOfClass("Humanoid")
        if hum then hum.AutoRotate = true end
        local hrp = char:FindFirstChild("HumanoidRootPart")
        if hrp then hrp.AssemblyLinearVelocity = Vector3.new(0,0,0) end
    end
end

local lookAttachment = nil
local lookOrientation = nil
local lookConnection = nil

local function setupLook()
    local char = lp.Character
    if not char then return end
    local hrp = char:FindFirstChild("HumanoidRootPart")
    if not hrp then return end
    if lookAttachment then lookAttachment:Destroy() end
    if lookOrientation then lookOrientation:Destroy() end
    lookAttachment = Instance.new("Attachment", hrp)
    lookOrientation = Instance.new("AlignOrientation", hrp)
    lookOrientation.Attachment0 = lookAttachment
    lookOrientation.Mode = Enum.OrientationAlignmentMode.OneAttachment
    lookOrientation.RigidityEnabled = true
    lookOrientation.Enabled = false
    if lookConnection then lookConnection:Disconnect() end
    local isLocked = false
    lookConnection = RunService.RenderStepped:Connect(function()
        if not AutoPlay.Enabled or not AutoPlay.Active then return end
        local char = lp.Character
        if not char then return end
        local hrp = char:FindFirstChild("HumanoidRootPart")
        if not hrp then return end
        if not lookAttachment or not lookOrientation then setupLook() return end
        local targetCFrame = CFrame.lookAt(hrp.Position, Vector3.new(TARGET_POS.X, hrp.Position.Y, TARGET_POS.Z))
        local currentYaw = hrp.CFrame:ToOrientation()
        local targetYaw = targetCFrame:ToOrientation()
        local diff = targetYaw - currentYaw
        while diff > math.pi do diff = diff - 2 * math.pi end
        while diff < -math.pi do diff = diff + 2 * math.pi end
        if math.abs(diff) < 0.01 then
            if not isLocked then
                isLocked = true
                lookOrientation.Enabled = true
                lookOrientation.CFrame = targetCFrame
                local hum = char:FindFirstChildOfClass("Humanoid")
                if hum then hum.AutoRotate = false end
            end
        else
            if isLocked then
                isLocked = false
                lookOrientation.Enabled = false
                local hum = char:FindFirstChildOfClass("Humanoid")
                if hum then hum.AutoRotate = true end
            end
            local step = math.min(0.1, math.abs(diff) * 0.3)
            local newYaw = currentYaw + (diff > 0 and step or -step)
            hrp.CFrame = CFrame.new(hrp.Position) * CFrame.Angles(0, newYaw, 0)
        end
    end)
end

local function cleanupLook()
    if lookConnection then lookConnection:Disconnect() end
    if lookAttachment then lookAttachment:Destroy() end
    if lookOrientation then lookOrientation:Destroy() end
    local char = lp.Character
    if char then
        local hum = char:FindFirstChildOfClass("Humanoid")
        if hum then hum.AutoRotate = true end
    end
end

BatAimbot = {Enabled = false, Active = false, FLY_SPEED = 55, heartbeatConn = nil, gui = nil, btn = nil}

local function createBatAimbotUI()
    BatAimbot.gui = Instance.new("ScreenGui")
    BatAimbot.gui.Name = "LockUI"
    BatAimbot.gui.ResetOnSpawn = false
    BatAimbot.gui.Enabled = false
    BatAimbot.gui.Parent = CoreGui
    BatAimbot.btn = Instance.new("TextButton")
    BatAimbot.btn.Size = UDim2.new(0,120,0,40)
    BatAimbot.btn.Position = UDim2.new(0.5,-60,0.8,0)
    BatAimbot.btn.Text = "Lock: OFF"
    BatAimbot.btn.Font = Enum.Font.GothamBold
    BatAimbot.btn.TextSize = 14
    BatAimbot.btn.TextColor3 = Color3.new(1,1,1)
    BatAimbot.btn.BackgroundColor3 = Color3.fromRGB(0,160,0)
    BatAimbot.btn.AutoButtonColor = true
    BatAimbot.btn.Parent = BatAimbot.gui
    local uiCorner = Instance.new("UICorner")
    uiCorner.CornerRadius = UDim.new(0,8)
    uiCorner.Parent = BatAimbot.btn
    if Config.Positions and Config.Positions.BatAimbotBtn then
        BatAimbot.btn.Position = UDim2.new(unpack(Config.Positions.BatAimbotBtn))
    end
    local dragging, dragInput, dragStart, startPos
    local function update(input)
        local delta = input.Position - dragStart
        BatAimbot.btn.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + delta.X, startPos.Y.Scale, startPos.Y.Offset + delta.Y)
    end
    BatAimbot.btn.InputBegan:Connect(function(input)
        if LockUIMove then return end
        if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
            dragging = true
            dragStart = input.Position
            startPos = BatAimbot.btn.Position
            input.Changed:Connect(function()
                if input.UserInputState == Enum.UserInputState.End then dragging = false end
            end)
        end
    end)
    BatAimbot.btn.InputChanged:Connect(function(input)
        if input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch then dragInput = input end
    end)
    UserInputService.InputChanged:Connect(function(input)
        if input == dragInput and dragging then update(input) end
    end)
    BatAimbot.btn.MouseButton1Click:Connect(function()
        if not BatAimbot.Enabled then return end
        BatAimbot.Active = not BatAimbot.Active
        BatAimbot.btn.Text = BatAimbot.Active and "Lock: ON" or "Lock: OFF"
        if BatAimbot.Active then
            if AutoPlay.Enabled and AutoPlay.Active then
                AutoPlay.Active = false
                AutoPlay.currentWaypoints = nil
                AutoPlay.currentWaypointIndex = 1
                if AutoPlay.btn then AutoPlay.btn.Text = "AutoPlay: OFF" end
                cleanupLook()
                for _, row in pairs(Pages["Protect"]:GetChildren()) do
                    if row:IsA("Frame") then
                        local label = row:FindFirstChild("TextLabel")
                        if label and label.Text == "Auto Play" then
                            local tglBg = row:FindFirstChild("Frame")
                            if tglBg then
                                local circle = tglBg:FindFirstChild("Frame")
                                if circle then
                                    tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                    circle.Position = UDim2.new(0.1,0,0.1,0)
                                end
                            end
                            local statusLabel = nil
                            for _, child in ipairs(row:GetChildren()) do
                                if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                            end
                            if statusLabel then statusLabel.Text = "OFF" end
                            break
                        end
                    end
                end
            end
            setupAimbot()
        else
            local character = lp.Character
            if character then
                local humanoidRootPart = character:FindFirstChild("HumanoidRootPart")
                if humanoidRootPart then humanoidRootPart.AssemblyLinearVelocity = Vector3.new(0,0,0) end
                local humanoid = character:FindFirstChildOfClass("Humanoid")
                if humanoid then humanoid.PlatformStand = false humanoid.AutoRotate = true end
            end
            cleanupAimbot()
        end
    end)
end

local function enableBatAimbot()
    if BatAimbot.Enabled then return end
    BatAimbot.Enabled = true
    if not BatAimbot.gui then createBatAimbotUI() end
    BatAimbot.gui.Enabled = true
    if Config.Other and Config.Other.BatAimbotActive ~= nil then BatAimbot.Active = Config.Other.BatAimbotActive else BatAimbot.Active = false end
    if BatAimbot.btn then
        BatAimbot.btn.Text = BatAimbot.Active and "Lock: ON" or "Lock: OFF"
        BatAimbot.btn.BackgroundColor3 = Color3.fromRGB(0,160,0)
    end
    if BatAimbot.Active then setupAimbot() end
end

local function disableBatAimbot()
    if not BatAimbot.Enabled then return end
    BatAimbot.Enabled = false
    BatAimbot.Active = false
    if BatAimbot.gui then BatAimbot.gui.Enabled = false end
    cleanupAimbot()
    local character = lp.Character
    if character then
        local humanoid = character:FindFirstChildOfClass("Humanoid")
        if humanoid then humanoid.PlatformStand = false humanoid.AutoRotate = true end
        local humanoidRootPart = character:FindFirstChild("HumanoidRootPart")
        if humanoidRootPart then humanoidRootPart.AssemblyLinearVelocity = Vector3.new(0,0,0) end
    end
end

AutoBat = {Enabled = false, heartbeatConn = nil}

local function enableAutoBat()
    if AutoBat.Enabled then return end
    AutoBat.Enabled = true
    AutoBat.heartbeatConn = RunService.Heartbeat:Connect(function()
        if not AutoBat.Enabled then return end
        local character = lp.Character
        if not character then return end
        local humanoid = character:FindFirstChildOfClass("Humanoid")
        if not humanoid then return end
        local bat = character:FindFirstChild("Bat")
        if bat and bat:IsA("Tool") then bat:Activate() end
    end)
end

local function disableAutoBat()
    if not AutoBat.Enabled then return end
    AutoBat.Enabled = false
    if AutoBat.heartbeatConn then AutoBat.heartbeatConn:Disconnect() end
end

AutoPlay = {
    Enabled = false, Active = false, WasActive = false,
    leftConnection = nil, rightConnection = nil,
    leftPhase = 1, rightPhase = 1,
    leftWait = false, rightWait = false,
    leftWaitStart = 0, rightWaitStart = 0,
    currentPlot = nil, plotScanConn = nil, lastScanTime = 0,
    gui = nil, btn = nil,
    plotPositions = {[3] = PLOT3_POS, [7] = PLOT7_POS}
}

local function GET_POS_1_OUT() return POSITION_1 + ((Vector3.new(POSITION_1.X, 0, POSITION_1.Z) - Vector3.new(POSITION_2.X, 0, POSITION_2.Z)).Unit * 3) end
local function GET_POS_R1_OUT() return POSITION_R1 + ((Vector3.new(POSITION_R1.X, 0, POSITION_R1.Z) - Vector3.new(POSITION_R2.X, 0, POSITION_R2.Z)).Unit * 3) end

local leftSequence = {GET_POS_1_OUT, POSITION_1, POSITION_2, POSITION_1, GET_POS_1_OUT, GET_POS_R1_OUT, POSITION_R1, POSITION_R2}
local rightSequence = {GET_POS_R1_OUT, POSITION_R1, POSITION_R2, POSITION_R1, GET_POS_R1_OUT, GET_POS_1_OUT, POSITION_1, POSITION_2}

local function startAutoPlayLeft()
    if AutoPlay.leftConnection then AutoPlay.leftConnection:Disconnect() end
    AutoPlay.leftPhase = 1
    AutoPlay.leftWait = false
    AutoPlay.leftWaitStart = 0

    AutoPlay.leftConnection = RunService.Heartbeat:Connect(function()
        if not AutoPlay.Enabled or not AutoPlay.Active or AutoPlay.currentPlot ~= 3 then return end
        
        local char = lp.Character
        if not char then return end
        
        local hrp = char:FindFirstChild("HumanoidRootPart")
        if not hrp then return end
        
        if AutoPlay.leftWait then
            hrp.AssemblyLinearVelocity = Vector3.new(0, hrp.AssemblyLinearVelocity.Y, 0)
            if tick() - AutoPlay.leftWaitStart >= 0.03 then
                AutoPlay.leftWait = false
                AutoPlay.leftPhase = AutoPlay.leftPhase + 1
            end
            return
        end
        
        if AutoPlay.leftPhase <= #leftSequence then
            local targetPos = leftSequence[AutoPlay.leftPhase]
            if type(targetPos) == "function" then targetPos = targetPos() end
            
            local currentPos = hrp.Position
            local targetFlat = Vector3.new(targetPos.X, currentPos.Y, targetPos.Z)
            local dist = (targetFlat - currentPos).Magnitude
            
            if dist < 1.5 then
                hrp.AssemblyLinearVelocity = Vector3.new(0, hrp.AssemblyLinearVelocity.Y, 0)
                if AutoPlay.leftPhase == 3 then
                    AutoPlay.leftWait = true
                    AutoPlay.leftWaitStart = tick()
                else
                    AutoPlay.leftPhase = AutoPlay.leftPhase + 1
                end
            else
                local moveDir = (targetFlat - currentPos).Unit
                local speedToUse = (AutoPlay.leftPhase >= 4) and (SpeedCustomizer.Enabled and SpeedCustomizer.StealValue or 29.5) or (SpeedCustomizer.Enabled and SpeedCustomizer.SpeedValue or 59.5)
                local velocity = Vector3.new(moveDir.X * speedToUse, hrp.AssemblyLinearVelocity.Y, moveDir.Z * speedToUse)
                hrp.AssemblyLinearVelocity = velocity
            end
        else
            hrp.AssemblyLinearVelocity = Vector3.new(0, hrp.AssemblyLinearVelocity.Y, 0)
            AutoPlay.Active = false
            if AutoPlay.btn then AutoPlay.btn.Text = "AutoPlay: OFF" end
            if AutoPlay.leftConnection then AutoPlay.leftConnection:Disconnect() AutoPlay.leftConnection = nil end
        end
    end)
end

local function startAutoPlayRight()
    if AutoPlay.rightConnection then AutoPlay.rightConnection:Disconnect() end
    AutoPlay.rightPhase = 1
    AutoPlay.rightWait = false
    AutoPlay.rightWaitStart = 0

    AutoPlay.rightConnection = RunService.Heartbeat:Connect(function()
        if not AutoPlay.Enabled or not AutoPlay.Active or AutoPlay.currentPlot ~= 7 then return end
        
        local char = lp.Character
        if not char then return end
        
        local hrp = char:FindFirstChild("HumanoidRootPart")
        if not hrp then return end
        
        if AutoPlay.rightWait then
            hrp.AssemblyLinearVelocity = Vector3.new(0, hrp.AssemblyLinearVelocity.Y, 0)
            if tick() - AutoPlay.rightWaitStart >= 0.03 then
                AutoPlay.rightWait = false
                AutoPlay.rightPhase = AutoPlay.rightPhase + 1
            end
            return
        end
        
        if AutoPlay.rightPhase <= #rightSequence then
            local targetPos = rightSequence[AutoPlay.rightPhase]
            if type(targetPos) == "function" then targetPos = targetPos() end
            
            local currentPos = hrp.Position
            local targetFlat = Vector3.new(targetPos.X, currentPos.Y, targetPos.Z)
            local dist = (targetFlat - currentPos).Magnitude
            
            if dist < 1.5 then
                hrp.AssemblyLinearVelocity = Vector3.new(0, hrp.AssemblyLinearVelocity.Y, 0)
                if AutoPlay.rightPhase == 3 then
                    AutoPlay.rightWait = true
                    AutoPlay.rightWaitStart = tick()
                else
                    AutoPlay.rightPhase = AutoPlay.rightPhase + 1
                end
            else
                local moveDir = (targetFlat - currentPos).Unit
                local speedToUse = (AutoPlay.rightPhase >= 4) and (SpeedCustomizer.Enabled and SpeedCustomizer.StealValue or 29.5) or (SpeedCustomizer.Enabled and SpeedCustomizer.SpeedValue or 59.5)
                local velocity = Vector3.new(moveDir.X * speedToUse, hrp.AssemblyLinearVelocity.Y, moveDir.Z * speedToUse)
                hrp.AssemblyLinearVelocity = velocity
            end
        else
            hrp.AssemblyLinearVelocity = Vector3.new(0, hrp.AssemblyLinearVelocity.Y, 0)
            AutoPlay.Active = false
            if AutoPlay.btn then AutoPlay.btn.Text = "AutoPlay: OFF" end
            if AutoPlay.rightConnection then AutoPlay.rightConnection:Disconnect() AutoPlay.rightConnection = nil end
        end
    end)
end

local function stopAutoPlayLeft()
    if AutoPlay.leftConnection then AutoPlay.leftConnection:Disconnect() AutoPlay.leftConnection = nil end
    local h = lp.Character and lp.Character:FindFirstChild("HumanoidRootPart")
    if h then 
        h.AssemblyLinearVelocity = Vector3.new(0, h.AssemblyLinearVelocity.Y, 0)
    end
end

local function stopAutoPlayRight()
    if AutoPlay.rightConnection then AutoPlay.rightConnection:Disconnect() AutoPlay.rightConnection = nil end
    local h = lp.Character and lp.Character:FindFirstChild("HumanoidRootPart")
    if h then 
        h.AssemblyLinearVelocity = Vector3.new(0, h.AssemblyLinearVelocity.Y, 0)
    end
end

local function createAutoPlayUI()
    AutoPlay.gui = Instance.new("ScreenGui")
    AutoPlay.gui.Name = "AutoPlayUI"
    AutoPlay.gui.ResetOnSpawn = false
    AutoPlay.gui.Enabled = false
    AutoPlay.gui.Parent = CoreGui
    AutoPlay.btn = Instance.new("TextButton")
    AutoPlay.btn.Size = UDim2.new(0,140,0,40)
    AutoPlay.btn.Position = UDim2.new(0.5,-70,0.7,0)
    AutoPlay.btn.Text = "AutoPlay: OFF"
    AutoPlay.btn.Font = Enum.Font.GothamBold
    AutoPlay.btn.TextSize = 14
    AutoPlay.btn.TextColor3 = Color3.new(1,1,1)
    AutoPlay.btn.BackgroundColor3 = Color3.fromRGB(0,160,0)
    AutoPlay.btn.AutoButtonColor = true
    AutoPlay.btn.Parent = AutoPlay.gui
    local uiCorner = Instance.new("UICorner")
    uiCorner.CornerRadius = UDim.new(0,8)
    uiCorner.Parent = AutoPlay.btn
    if Config.Positions and Config.Positions.AutoPlayBtn then
        AutoPlay.btn.Position = UDim2.new(unpack(Config.Positions.AutoPlayBtn))
    end
    local dragging, dragInput, dragStart, startPos
    local function update(input)
        local delta = input.Position - dragStart
        AutoPlay.btn.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + delta.X, startPos.Y.Scale, startPos.Y.Offset + delta.Y)
    end
    AutoPlay.btn.InputBegan:Connect(function(input)
        if LockUIMove then return end
        if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
            dragging = true
            dragStart = input.Position
            startPos = AutoPlay.btn.Position
            input.Changed:Connect(function()
                if input.UserInputState == Enum.UserInputState.End then dragging = false end
            end)
        end
    end)
    AutoPlay.btn.InputChanged:Connect(function(input)
        if input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch then dragInput = input end
    end)
    UserInputService.InputChanged:Connect(function(input)
        if input == dragInput and dragging then update(input) end
    end)
    AutoPlay.btn.MouseButton1Click:Connect(function()
        if not AutoPlay.Enabled then return end
        AutoPlay.Active = not AutoPlay.Active
        AutoPlay.btn.Text = AutoPlay.Active and "AutoPlay: ON" or "AutoPlay: OFF"
        if AutoPlay.Active then
            if BatAimbot.Enabled and BatAimbot.Active then
                BatAimbot.Active = false
                if BatAimbot.btn then BatAimbot.btn.Text = "Lock: OFF" end
                cleanupAimbot()
                for _, row in pairs(Pages["Combat"]:GetChildren()) do
                    if row:IsA("Frame") then
                        local label = row:FindFirstChild("TextLabel")
                        if label and label.Text == "Lock" then
                            local tglBg = row:FindFirstChild("Frame")
                            if tglBg then
                                local circle = tglBg:FindFirstChild("Frame")
                                if circle then
                                    tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                    circle.Position = UDim2.new(0.1,0,0.1,0)
                                end
                            end
                            local statusLabel = nil
                            for _, child in ipairs(row:GetChildren()) do
                                if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                            end
                            if statusLabel then statusLabel.Text = "OFF" end
                            break
                        end
                    end
                end
            end
            if AutoPlay.currentPlot == 3 then
                startAutoPlayLeft()
            elseif AutoPlay.currentPlot == 7 then
                startAutoPlayRight()
            end
        else
            stopAutoPlayLeft()
            stopAutoPlayRight()
        end
    end)
end

local function getPlotOwner(plotPart)
    if not plotPart then return "Unknown" end
    for _, child in ipairs(plotPart:GetDescendants()) do
        if child:IsA("SurfaceGui") then
            for _, label in ipairs(child:GetDescendants()) do
                if label:IsA("TextLabel") and label.Text ~= "" then return label.Text end
            end
        end
    end
    return "Unknown"
end

local function checkMyPlot()
    for plotNum, position in pairs(AutoPlay.plotPositions) do
        for _, obj in ipairs(workspace:GetDescendants()) do
            if obj:IsA("BasePart") and obj.Name == "PlotSign" then
                local dist = (obj.Position - position).Magnitude
                if dist < 5 then
                    local owner = getPlotOwner(obj)
                    if owner and (string.find(owner, lp.Name) or string.find(owner, lp.DisplayName)) then
                        return plotNum
                    end
                end
            end
        end
    end
    return nil
end

local function enableAutoPlay()
    if AutoPlay.Enabled then return end
    AutoPlay.Enabled = true
    AutoPlay.Active = false
    AutoPlay.WasActive = false
    AutoPlay.currentPlot = nil
    if not AutoPlay.gui then createAutoPlayUI() end
    AutoPlay.gui.Enabled = true
    if AutoPlay.btn then AutoPlay.btn.Text = "AutoPlay: OFF" end
    
    AutoPlay.plotScanConn = RunService.Heartbeat:Connect(function()
        if not AutoPlay.Enabled then return end
        local currentTime = tick()
        if not AutoPlay.lastScanTime or currentTime - AutoPlay.lastScanTime >= 1 then
            AutoPlay.lastScanTime = currentTime
            local newPlot = checkMyPlot()
            if newPlot ~= AutoPlay.currentPlot then
                AutoPlay.currentPlot = newPlot
                if AutoPlay.Active then
                    if newPlot == 3 then
                        stopAutoPlayRight()
                        startAutoPlayLeft()
                    elseif newPlot == 7 then
                        stopAutoPlayLeft()
                        startAutoPlayRight()
                    end
                end
            end
        end
    end)
end

local function disableAutoPlay()
    if not AutoPlay.Enabled then return end
    AutoPlay.Enabled = false
    AutoPlay.Active = false
    AutoPlay.WasActive = false
    AutoPlay.currentPlot = nil
    if AutoPlay.gui then AutoPlay.gui.Enabled = false end
    if AutoPlay.plotScanConn then AutoPlay.plotScanConn:Disconnect() end
    stopAutoPlayLeft()
    stopAutoPlayRight()
end

WalkFling = {Enabled = false, Active = false, connections = {}, featureState = false, gui = nil, btn = nil}

local function createWalkFlingUI()
    WalkFling.gui = Instance.new("ScreenGui")
    WalkFling.gui.Name = "WalkFlingUI"
    WalkFling.gui.ResetOnSpawn = false
    WalkFling.gui.Enabled = false
    WalkFling.gui.Parent = CoreGui
    WalkFling.btn = Instance.new("TextButton")
    WalkFling.btn.Size = UDim2.new(0,120,0,40)
    WalkFling.btn.Position = UDim2.new(0.5,-60,0.85,0)
    WalkFling.btn.Text = "WalkFling: OFF"
    WalkFling.btn.Font = Enum.Font.GothamBold
    WalkFling.btn.TextSize = 14
    WalkFling.btn.TextColor3 = Color3.new(1,1,1)
    WalkFling.btn.BackgroundColor3 = Color3.fromRGB(0,160,0)
    WalkFling.btn.AutoButtonColor = true
    WalkFling.btn.Parent = WalkFling.gui
    local uiCorner = Instance.new("UICorner")
    uiCorner.CornerRadius = UDim.new(0,8)
    uiCorner.Parent = WalkFling.btn
    if Config.Positions and Config.Positions.WalkFlingBtn then
        WalkFling.btn.Position = UDim2.new(unpack(Config.Positions.WalkFlingBtn))
    end
    local dragging, dragInput, dragStart, startPos
    local function update(input)
        local delta = input.Position - dragStart
        WalkFling.btn.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + delta.X, startPos.Y.Scale, startPos.Y.Offset + delta.Y)
    end
    WalkFling.btn.InputBegan:Connect(function(input)
        if LockUIMove then return end
        if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
            dragging = true
            dragStart = input.Position
            startPos = WalkFling.btn.Position
            input.Changed:Connect(function()
                if input.UserInputState == Enum.UserInputState.End then dragging = false end
            end)
        end
    end)
    WalkFling.btn.InputChanged:Connect(function(input)
        if input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch then dragInput = input end
    end)
    UserInputService.InputChanged:Connect(function(input)
        if input == dragInput and dragging then update(input) end
    end)
    WalkFling.btn.MouseButton1Click:Connect(function()
        if not WalkFling.Enabled then return end
        WalkFling.Active = not WalkFling.Active
        WalkFling.btn.Text = WalkFling.Active and "WalkFling: ON" or "WalkFling: OFF"
        if WalkFling.Active then enableWalkFling() else disableWalkFling() end
    end)
end

local function enableWalkFling()
    if not WalkFling.Enabled then return end
    WalkFling.featureState = true
    WalkFling.connections = WalkFling.connections or {}
    WalkFling.connections.FreezePlayer = WalkFling.connections.FreezePlayer or {}
    local walkflinging = false
    local function disablePlayerCollisions()
        local conn = RunService.Stepped:Connect(function()
            if not WalkFling.featureState then conn:Disconnect() return end
            local myChar = lp.Character
            if myChar then
                for _, plr in ipairs(Players:GetPlayers()) do
                    if plr ~= lp and plr.Character then
                        for _, part in ipairs(plr.Character:GetChildren()) do
                            if part:IsA("BasePart") then part.CanCollide = false end
                        end
                    end
                end
            end
        end)
        table.insert(WalkFling.connections.FreezePlayer, conn)
    end
    local function stopWalkFling() walkflinging = false end
    local function startWalkFling()
        local character = lp.Character or lp.CharacterAdded:Wait()
        local humanoid = character:FindFirstChildWhichIsA("Humanoid")
        if humanoid then
            local diedConn = humanoid.Died:Connect(function() stopWalkFling() end)
            table.insert(WalkFling.connections.FreezePlayer, diedConn)
        end
        walkflinging = true
        local flingConn = coroutine.create(function()
            repeat
                RunService.Heartbeat:Wait()
                if not WalkFling.featureState then break end
                character = lp.Character
                local root = character and character:FindFirstChild("HumanoidRootPart")
                local vel, movel = nil, 0.1
                while not (character and character.Parent and root and root.Parent) do
                    RunService.Heartbeat:Wait()
                    if not WalkFling.featureState then break end
                    character = lp.Character
                    root = character and character:FindFirstChild("HumanoidRootPart")
                end
                if not WalkFling.featureState then break end
                vel = root.Velocity
                root.Velocity = vel * 10000 + Vector3.new(0,10000,0)
                RunService.RenderStepped:Wait()
                if character and character.Parent and root and root.Parent then root.Velocity = vel end
                RunService.Stepped:Wait()
                if character and character.Parent and root and root.Parent then
                    root.Velocity = vel + Vector3.new(0, movel, 0)
                    movel = movel * -1
                end
            until walkflinging == false or not WalkFling.featureState
        end)
        coroutine.resume(flingConn)
        table.insert(WalkFling.connections.FreezePlayer, flingConn)
    end
    disablePlayerCollisions()
    startWalkFling()
end

local function disableWalkFling()
    WalkFling.featureState = false
    for _, conn in ipairs(WalkFling.connections.FreezePlayer or {}) do
        if conn then
            if typeof(conn) == "RBXScriptConnection" then pcall(function() conn:Disconnect() end)
            elseif typeof(conn) == "thread" then pcall(function() task.cancel(conn) end) end
        end
    end
    WalkFling.connections.FreezePlayer = {}
end

local function enableWalkFlingToggle()
    if WalkFling.Enabled then return end
    WalkFling.Enabled = true
    WalkFling.Active = false
    WalkFling.featureState = false
    if not WalkFling.gui then createWalkFlingUI() end
    WalkFling.gui.Enabled = true
    if WalkFling.btn then WalkFling.btn.Text = "WalkFling: OFF" end
end

local function disableWalkFlingToggle()
    if not WalkFling.Enabled then return end
    WalkFling.Enabled = false
    WalkFling.Active = false
    WalkFling.featureState = false
    if WalkFling.gui then WalkFling.gui.Enabled = false end
    disableWalkFling()
end

Drop = {Enabled = false, gui = nil, btn = nil, wfConns = {}, wfActive = false}

local function createDropUI()
    Drop.gui = Instance.new("ScreenGui")
    Drop.gui.Name = "DropUI"
    Drop.gui.ResetOnSpawn = false
    Drop.gui.Enabled = false
    Drop.gui.Parent = CoreGui
    Drop.btn = Instance.new("TextButton")
    Drop.btn.Size = UDim2.new(0,100,0,40)
    Drop.btn.Position = UDim2.new(0.5,-50,0.75,0)
    Drop.btn.Text = "Drop"
    Drop.btn.Font = Enum.Font.GothamBold
    Drop.btn.TextSize = 14
    Drop.btn.TextColor3 = Color3.new(1,1,1)
    Drop.btn.BackgroundColor3 = Color3.fromRGB(200,50,50)
    Drop.btn.AutoButtonColor = true
    Drop.btn.Parent = Drop.gui
    local uiCorner = Instance.new("UICorner")
    uiCorner.CornerRadius = UDim.new(0,8)
    uiCorner.Parent = Drop.btn
    if Config.Positions and Config.Positions.DropBtn then
        Drop.btn.Position = UDim2.new(unpack(Config.Positions.DropBtn))
    end
    local dragging, dragInput, dragStart, startPos
    local function update(input)
        local delta = input.Position - dragStart
        Drop.btn.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + delta.X, startPos.Y.Scale, startPos.Y.Offset + delta.Y)
    end
    Drop.btn.InputBegan:Connect(function(input)
        if LockUIMove then return end
        if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
            dragging = true
            dragStart = input.Position
            startPos = Drop.btn.Position
            input.Changed:Connect(function()
                if input.UserInputState == Enum.UserInputState.End then dragging = false end
            end)
        end
    end)
    Drop.btn.InputChanged:Connect(function(input)
        if input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch then dragInput = input end
    end)
    UserInputService.InputChanged:Connect(function(input)
        if input == dragInput and dragging then update(input) end
    end)
    Drop.btn.MouseButton1Click:Connect(function()
        if BatAimbot.Enabled and BatAimbot.Active then
            BatAimbot.Active = false
            if BatAimbot.btn then BatAimbot.btn.Text = "Lock: OFF" end
            cleanupAimbot()
            for _, row in pairs(Pages["Combat"]:GetChildren()) do
                if row:IsA("Frame") then
                    local label = row:FindFirstChild("TextLabel")
                    if label and label.Text == "Lock" then
                        local tglBg = row:FindFirstChild("Frame")
                        if tglBg then
                            local circle = tglBg:FindFirstChild("Frame")
                            if circle then
                                tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                circle.Position = UDim2.new(0.1,0,0.1,0)
                            end
                        end
                        local statusLabel = nil
                        for _, child in ipairs(row:GetChildren()) do
                            if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                        end
                        if statusLabel then statusLabel.Text = "OFF" end
                        break
                    end
                end
            end
        end
        if AutoPlay.Enabled and AutoPlay.Active then
            AutoPlay.Active = false
            if AutoPlay.btn then AutoPlay.btn.Text = "AutoPlay: OFF" end
            stopAutoPlayLeft()
            stopAutoPlayRight()
            for _, row in pairs(Pages["Protect"]:GetChildren()) do
                if row:IsA("Frame") then
                    local label = row:FindFirstChild("TextLabel")
                    if label and label.Text == "Auto Play" then
                        local tglBg = row:FindFirstChild("Frame")
                        if tglBg then
                            local circle = tglBg:FindFirstChild("Frame")
                            if circle then
                                tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                circle.Position = UDim2.new(0.1,0,0.1,0)
                            end
                        end
                        local statusLabel = nil
                        for _, child in ipairs(row:GetChildren()) do
                            if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                        end
                        if statusLabel then statusLabel.Text = "OFF" end
                        break
                    end
                end
            end
        end
        local _wfConns = {}
        local _wfActive = false
        local player = lp
        local function startWalkFling()
            _wfActive = true
            table.insert(_wfConns, RunService.Stepped:Connect(function()
                if not _wfActive then return end
                for _, p in ipairs(Players:GetPlayers()) do
                    if p ~= player and p.Character then
                        for _, part in ipairs(p.Character:GetChildren()) do
                            if part:IsA("BasePart") then part.CanCollide = false end
                        end
                    end
                end
            end))
            local co = coroutine.create(function()
                while _wfActive do
                    RunService.Heartbeat:Wait()
                    local char = player.Character
                    local root = char and char:FindFirstChild("HumanoidRootPart")
                    if not root then RunService.Heartbeat:Wait() continue end
                    local vel = root.Velocity
                    root.Velocity = vel * 10000 + Vector3.new(0,10000,0)
                    RunService.RenderStepped:Wait()
                    if root and root.Parent then root.Velocity = vel end
                    RunService.Stepped:Wait()
                    if root and root.Parent then root.Velocity = vel + Vector3.new(0,0.1,0) end
                end
            end)
            coroutine.resume(co)
            table.insert(_wfConns, co)
        end
        local function stopWalkFling()
            _wfActive = false
            for _, c in ipairs(_wfConns) do
                if typeof(c) == "RBXScriptConnection" then c:Disconnect()
                elseif typeof(c) == "thread" then pcall(task.cancel, c) end
            end
            _wfConns = {}
        end
        startWalkFling()
        task.delay(0.4, stopWalkFling)
    end)
end

local function enableDrop()
    if Drop.Enabled then return end
    Drop.Enabled = true
    if not Drop.gui then createDropUI() end
    Drop.gui.Enabled = true
end

local function disableDrop()
    if not Drop.Enabled then return end
    Drop.Enabled = false
    if Drop.gui then Drop.gui.Enabled = false end
end

NoPlayerCollision = {Enabled = false, connections = {}}

local function enableNoPlayerCollision()
    if NoPlayerCollision.Enabled then return end
    NoPlayerCollision.Enabled = true
    local function setCollisions(state)
        for _, plr in ipairs(Players:GetPlayers()) do
            if plr ~= lp and plr.Character then
                for _, part in ipairs(plr.Character:GetDescendants()) do
                    if part:IsA("BasePart") then part.CanCollide = state end
                end
            end
        end
    end
    setCollisions(false)
    local characterAddedConn = lp.CharacterAdded:Connect(function() task.wait(0.5) setCollisions(false) end)
    table.insert(NoPlayerCollision.connections, characterAddedConn)
    local playerAddedConn = Players.PlayerAdded:Connect(function(plr)
        plr.CharacterAdded:Connect(function()
            task.wait(0.5)
            if plr ~= lp and plr.Character then
                for _, part in ipairs(plr.Character:GetDescendants()) do
                    if part:IsA("BasePart") then part.CanCollide = false end
                end
            end
        end)
    end)
    table.insert(NoPlayerCollision.connections, playerAddedConn)
    local heartbeatConn = RunService.Heartbeat:Connect(function()
        if not NoPlayerCollision.Enabled then return end
        for _, plr in ipairs(Players:GetPlayers()) do
            if plr ~= lp and plr.Character then
                for _, part in ipairs(plr.Character:GetDescendants()) do
                    if part:IsA("BasePart") and part.CanCollide == true then part.CanCollide = false end
                end
            end
        end
    end)
    table.insert(NoPlayerCollision.connections, heartbeatConn)
end

local function disableNoPlayerCollision()
    if not NoPlayerCollision.Enabled then return end
    NoPlayerCollision.Enabled = false
    for _, conn in ipairs(NoPlayerCollision.connections) do pcall(function() conn:Disconnect() end) end
    NoPlayerCollision.connections = {}
    for _, plr in ipairs(Players:GetPlayers()) do
        if plr ~= lp and plr.Character then
            for _, part in ipairs(plr.Character:GetDescendants()) do
                if part:IsA("BasePart") then part.CanCollide = true end
            end
        end
    end
end

AutoSteal = {
    Enabled = false, STEAL_RADIUS = 8, STEAL_DURATION = 0.2, isStealing = false, StealData = {},
    screenGui = nil, barContainer = nil, progressBar = nil, statusLabel = nil, heartbeatConn = nil, progressConn = nil
}

local function createStealUI()
    AutoSteal.screenGui = Instance.new("ScreenGui")
    AutoSteal.screenGui.Name = "StealProgress"
    AutoSteal.screenGui.ResetOnSpawn = false
    AutoSteal.screenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
    AutoSteal.screenGui.Parent = lp:WaitForChild("PlayerGui")
    AutoSteal.barContainer = Instance.new("Frame")
    AutoSteal.barContainer.Size = UDim2.new(0,200,0,28)
    AutoSteal.barContainer.Position = UDim2.new(0.5,-100,0.05,0)
    AutoSteal.barContainer.BackgroundColor3 = Color3.fromRGB(20,20,30)
    AutoSteal.barContainer.BackgroundTransparency = 0.2
    AutoSteal.barContainer.BorderSizePixel = 0
    AutoSteal.barContainer.Parent = AutoSteal.screenGui
    local containerCorner = Instance.new("UICorner")
    containerCorner.CornerRadius = UDim.new(0,14)
    containerCorner.Parent = AutoSteal.barContainer
    local containerStroke = Instance.new("UIStroke")
    containerStroke.Color = Color3.fromRGB(0,255,0)
    containerStroke.Thickness = 1.5
    containerStroke.Transparency = 0.7
    containerStroke.Parent = AutoSteal.barContainer
    local barBackground = Instance.new("Frame")
    barBackground.Size = UDim2.new(1,-8,1,-8)
    barBackground.Position = UDim2.new(0,4,0,4)
    barBackground.BackgroundColor3 = Color3.fromRGB(10,10,15)
    barBackground.BackgroundTransparency = 0.3
    barBackground.BorderSizePixel = 0
    barBackground.Parent = AutoSteal.barContainer
    local barBgCorner = Instance.new("UICorner")
    barBgCorner.CornerRadius = UDim.new(0,10)
    barBgCorner.Parent = barBackground
    AutoSteal.progressBar = Instance.new("Frame")
    AutoSteal.progressBar.Size = UDim2.new(0,0,1,0)
    AutoSteal.progressBar.BackgroundColor3 = Color3.fromRGB(0,255,0)
    AutoSteal.progressBar.BorderSizePixel = 0
    AutoSteal.progressBar.Parent = barBackground
    local barCorner = Instance.new("UICorner")
    barCorner.CornerRadius = UDim.new(0,10)
    barCorner.Parent = AutoSteal.progressBar
    AutoSteal.statusLabel = Instance.new("TextLabel")
    AutoSteal.statusLabel.Size = UDim2.new(1,-16,1,0)
    AutoSteal.statusLabel.Position = UDim2.new(0,8,0,0)
    AutoSteal.statusLabel.BackgroundTransparency = 1
    AutoSteal.statusLabel.Text = "READY"
    AutoSteal.statusLabel.TextColor3 = Color3.fromRGB(200,200,200)
    AutoSteal.statusLabel.TextSize = 13
    AutoSteal.statusLabel.Font = Enum.Font.GothamSemibold
    AutoSteal.statusLabel.TextXAlignment = Enum.TextXAlignment.Left
    AutoSteal.statusLabel.Parent = AutoSteal.barContainer
end

local function getHRP()
    local c = lp.Character
    if c then return c:FindFirstChild("HumanoidRootPart") or c:FindFirstChild("Torso") or c:FindFirstChild("UpperTorso") end
    return nil
end

local function updateProgress()
    if not AutoSteal.isStealing then return end
    local startTime = tick()
    local duration = AutoSteal.STEAL_DURATION
    if AutoSteal.statusLabel then AutoSteal.statusLabel.Text = "STEALING" end
    if AutoSteal.progressBar then AutoSteal.progressBar.Size = UDim2.new(0,0,1,0) end
    if AutoSteal.progressConn then AutoSteal.progressConn:Disconnect() end
    AutoSteal.progressConn = RunService.Heartbeat:Connect(function()
        if not AutoSteal.isStealing then
            AutoSteal.progressConn:Disconnect()
            AutoSteal.progressConn = nil
            return
        end
        local elapsed = tick() - startTime
        local progress = math.min(elapsed / duration, 1)
        if AutoSteal.progressBar then AutoSteal.progressBar.Size = UDim2.new(progress,0,1,0) end
        if progress >= 1 then
            AutoSteal.progressConn:Disconnect()
            AutoSteal.progressConn = nil
            if AutoSteal.progressBar then AutoSteal.progressBar.Size = UDim2.new(0,0,1,0) end
            if AutoSteal.statusLabel then AutoSteal.statusLabel.Text = "READY" end
        end
    end)
end

local function isMyPlotByName(pn)
    local plots = workspace:FindFirstChild("Plots")
    if not plots then return false end
    local plot = plots:FindFirstChild(pn)
    if not plot then return false end
    local sign = plot:FindFirstChild("PlotSign")
    if sign then
        local yb = sign:FindFirstChild("YourBase")
        if yb and yb:IsA("BillboardGui") then return yb.Enabled == true end
    end
    return false
end

local function findNearestPrompt()
    local hrp = getHRP()
    if not hrp then return nil end
    local plots = workspace:FindFirstChild("Plots")
    if not plots then return nil end
    local nearest, dist = nil, math.huge
    for _, plot in ipairs(plots:GetChildren()) do
        if isMyPlotByName(plot.Name) then continue end
        local pods = plot:FindFirstChild("AnimalPodiums")
        if not pods then continue end
        for _, pod in ipairs(pods:GetChildren()) do
            local base = pod:FindFirstChild("Base")
            if not base then continue end
            local spawn = base:FindFirstChild("Spawn")
            if not spawn then continue end
            local d = (spawn.Position - hrp.Position).Magnitude
            if d <= AutoSteal.STEAL_RADIUS and d < dist then
                local att = spawn:FindFirstChild("PromptAttachment")
                if att then
                    for _, p in ipairs(att:GetChildren()) do
                        if p:IsA("ProximityPrompt") and p.ActionText and p.ActionText:find("Steal") then
                            nearest, dist = p, d
                        end
                    end
                end
            end
        end
    end
    return nearest
end

local function executeSteal(prompt)
    if AutoSteal.isStealing then return end
    if not AutoSteal.StealData[prompt] then
        AutoSteal.StealData[prompt] = {hold = {}, trigger = {}, ready = true}
        if getconnections then
            for _, c in ipairs(getconnections(prompt.PromptButtonHoldBegan)) do
                if c.Function then table.insert(AutoSteal.StealData[prompt].hold, c.Function) end
            end
            for _, c in ipairs(getconnections(prompt.Triggered)) do
                if c.Function then table.insert(AutoSteal.StealData[prompt].trigger, c.Function) end
            end
        end
    end
    local data = AutoSteal.StealData[prompt]
    if not data.ready then return end
    data.ready = false
    AutoSteal.isStealing = true
    updateProgress()
    task.spawn(function()
        for _, f in ipairs(data.hold) do pcall(function() f() end) end
        task.wait(AutoSteal.STEAL_DURATION)
        for _, f in ipairs(data.trigger) do pcall(function() f() end) end
        data.ready = true
        AutoSteal.isStealing = false
    end)
end

local function enableAutoSteal()
    if AutoSteal.Enabled then return end
    AutoSteal.Enabled = true
    if not AutoSteal.screenGui then createStealUI() end
    AutoSteal.screenGui.Enabled = true
    lp.CharacterAdded:Connect(function() AutoSteal.isStealing = false end)
    AutoSteal.heartbeatConn = RunService.Heartbeat:Connect(function()
        if not AutoSteal.Enabled then return end
        if AutoSteal.isStealing then return end
        local success, prompt = pcall(findNearestPrompt)
        if success and prompt then pcall(executeSteal, prompt) end
    end)
end

local function disableAutoSteal()
    if not AutoSteal.Enabled then return end
    AutoSteal.Enabled = false
    if AutoSteal.screenGui then AutoSteal.screenGui.Enabled = false end
    if AutoSteal.heartbeatConn then AutoSteal.heartbeatConn:Disconnect() end
    if AutoSteal.progressConn then AutoSteal.progressConn:Disconnect() end
end

AutoTp = {
    Enabled = false, PlotPositions = {[3] = PLOT3_POS, [7] = PLOT7_POS},
    teleportPos1 = AUTOPLAY_PLOT3_POS, teleportPos2 = AUTOPLAY_PLOT7_POS,
    connection = nil, currentPlot = nil, plotScanConn = nil
}

local function teleportToPos(pos)
    local char = lp.Character
    if char then
        local hrp = char:FindFirstChild("HumanoidRootPart")
        if hrp then
            hrp.CFrame = CFrame.new(pos)
            hrp.AssemblyLinearVelocity = Vector3.new(0,0,0)
        else
            char:PivotTo(CFrame.new(pos))
        end
    end
end

local function setupTp()
    if AutoTp.connection then AutoTp.connection:Disconnect() end
    local humanoid = lp.Character and lp.Character:FindFirstChild("Humanoid")
    if humanoid then
        AutoTp.connection = humanoid.StateChanged:Connect(function(_, newState)
            if BatAimbot.Enabled and BatAimbot.Active then return end
            if newState == Enum.HumanoidStateType.Physics or newState == Enum.HumanoidStateType.Ragdoll or newState == Enum.HumanoidStateType.FallingDown then
                if AutoTp.currentPlot == 7 then
                    teleportToPos(AutoTp.teleportPos1)
                elseif AutoTp.currentPlot == 3 then
                    teleportToPos(AutoTp.teleportPos2)
                end
            end
        end)
    end
end

local function enableAutoTp()
    if AutoTp.Enabled then return end
    AutoTp.Enabled = true
    AutoTp.currentPlot = nil
    AutoTp.plotScanConn = RunService.Heartbeat:Connect(function()
        if not AutoTp.Enabled then return end
        local currentTime = tick()
        if not AutoTp.lastScanTime or currentTime - AutoTp.lastScanTime >= 1 then
            AutoTp.lastScanTime = currentTime
            AutoTp.currentPlot = getMyPlot()
        end
    end)
    lp.CharacterAdded:Connect(function() task.wait(0.5) setupTp() end)
    if lp.Character then setupTp() end
end

local function disableAutoTp()
    if not AutoTp.Enabled then return end
    AutoTp.Enabled = false
    if AutoTp.connection then AutoTp.connection:Disconnect() end
    if AutoTp.plotScanConn then AutoTp.plotScanConn:Disconnect() end
    AutoTp.currentPlot = nil
end

XrayBase = {Enabled = false, OriginalTransparency = {}, Connections = {}, BaseKeywords = {"base", "claim"}}

local function isPlayerBase(obj)
    if not (obj:IsA("BasePart") or obj:IsA("MeshPart") or obj:IsA("UnionOperation")) then return false end
    local n = obj.Name:lower()
    local p = obj.Parent and obj.Parent.Name:lower() or ""
    for _, keyword in ipairs(XrayBase.BaseKeywords) do
        if n:find(keyword) or p:find(keyword) then return true end
    end
    return false
end

local function applyTransparency(obj)
    if isPlayerBase(obj) then
        if not XrayBase.OriginalTransparency[obj] then XrayBase.OriginalTransparency[obj] = obj.LocalTransparencyModifier end
        obj.LocalTransparencyModifier = 0.8
    end
end

local function enableXrayBase()
    if XrayBase.Enabled then return end
    XrayBase.Enabled = true
    for _, obj in ipairs(Workspace:GetDescendants()) do applyTransparency(obj) end
    XrayBase.Connections.descendantAdded = Workspace.DescendantAdded:Connect(function(obj) applyTransparency(obj) end)
    XrayBase.Connections.characterAdded = lp.CharacterAdded:Connect(function()
        task.wait(0.5)
        for _, obj in ipairs(Workspace:GetDescendants()) do applyTransparency(obj) end
    end)
end

local function disableXrayBase()
    if not XrayBase.Enabled then return end
    XrayBase.Enabled = false
    for _, conn in pairs(XrayBase.Connections) do conn:Disconnect() end
    XrayBase.Connections = {}
    for obj, original in pairs(XrayBase.OriginalTransparency) do obj.LocalTransparencyModifier = original end
    XrayBase.OriginalTransparency = {}
end

NoAnim = {Enabled = false, CharacterConnections = {}}

local function disableAnims(character)
    local humanoid = character:FindFirstChildOfClass("Humanoid")
    if not humanoid then return end
    for _, track in pairs(humanoid:GetPlayingAnimationTracks()) do track:Stop() end
    if NoAnim.CharacterConnections[character] then NoAnim.CharacterConnections[character]:Disconnect() end
    NoAnim.CharacterConnections[character] = humanoid.AnimationPlayed:Connect(function(track) track:Stop() end)
end

local function enableNoAnim()
    if NoAnim.Enabled then return end
    NoAnim.Enabled = true
    if lp.Character then disableAnims(lp.Character) end
    NoAnim.CharacterConnections.characterAdded = lp.CharacterAdded:Connect(function(char) disableAnims(char) end)
end

local function disableNoAnim()
    if not NoAnim.Enabled then return end
    NoAnim.Enabled = false
    if NoAnim.CharacterConnections.characterAdded then NoAnim.CharacterConnections.characterAdded:Disconnect() end
    for character, conn in pairs(NoAnim.CharacterConnections) do
        if character ~= "characterAdded" then conn:Disconnect() end
    end
    NoAnim.CharacterConnections = {}
    if lp.Character then
        local humanoid = lp.Character:FindFirstChildOfClass("Humanoid")
        if humanoid and NoAnim.CharacterConnections[lp.Character] then
            NoAnim.CharacterConnections[lp.Character]:Disconnect()
            NoAnim.CharacterConnections[lp.Character] = nil
        end
    end
end

PlayerESP = {Enabled = false, ESP_COLOR = Color3.fromRGB(85,255,85), Highlights = {}, Billboards = {}, Connections = {}}

local function createHighlight(character)
    local h = Instance.new("Highlight")
    h.Name = "CocoX_PlayerESP_Highlight"
    h.Adornee = character
    h.FillColor = PlayerESP.ESP_COLOR
    h.FillTransparency = 0.25
    h.OutlineColor = PlayerESP.ESP_COLOR
    h.OutlineTransparency = 0
    h.DepthMode = Enum.HighlightDepthMode.AlwaysOnTop
    h.Parent = CoreGui
    return h
end

local function createBillboard(character, player)
    local hrp = character:WaitForChild("HumanoidRootPart", 5)
    if not hrp then return nil end
    local bb = Instance.new("BillboardGui")
    bb.Name = "CocoX_PlayerESP_Name"
    bb.Adornee = hrp
    bb.AlwaysOnTop = true
    bb.Size = UDim2.new(0,100,0,20)
    bb.StudsOffsetWorldSpace = Vector3.new(0,3,0)
    bb.MaxDistance = 600
    bb.Parent = CoreGui
    local bg = Instance.new("Frame", bb)
    bg.Size = UDim2.new(1,0,1,0)
    bg.BackgroundColor3 = Color3.fromRGB(0,0,0)
    bg.BackgroundTransparency = 0.4
    Instance.new("UICorner", bg).CornerRadius = UDim.new(0,6)
    local txt = Instance.new("TextLabel", bg)
    txt.Size = UDim2.new(1,0,1,0)
    txt.BackgroundTransparency = 1
    txt.Font = Enum.Font.GothamSemibold
    txt.TextSize = 13
    txt.TextColor3 = Color3.new(1,1,1)
    txt.TextStrokeTransparency = 0.2
    txt.Text = player.DisplayName
    return bb
end

local function attachESP(player)
    if player == lp then return end
    local function apply(character)
        if PlayerESP.Highlights[player] then pcall(function() PlayerESP.Highlights[player]:Destroy() end) end
        if PlayerESP.Billboards[player] then pcall(function() PlayerESP.Billboards[player]:Destroy() end) end
        PlayerESP.Highlights[player] = createHighlight(character)
        PlayerESP.Billboards[player] = createBillboard(character, player)
    end
    if player.Character then apply(player.Character) end
    local conn = player.CharacterAdded:Connect(apply)
    table.insert(PlayerESP.Connections, conn)
end

local function removeESP(player)
    if PlayerESP.Highlights[player] then pcall(function() PlayerESP.Highlights[player]:Destroy() end) end
    if PlayerESP.Billboards[player] then pcall(function() PlayerESP.Billboards[player]:Destroy() end) end
end

local function enableESP()
    if PlayerESP.Enabled then return end
    PlayerESP.Enabled = true
    for _, p in ipairs(Players:GetPlayers()) do attachESP(p) end
    table.insert(PlayerESP.Connections, Players.PlayerAdded:Connect(function(p) attachESP(p) end))
    table.insert(PlayerESP.Connections, Players.PlayerRemoving:Connect(function(p) removeESP(p) end))
end

local function disableESP()
    if not PlayerESP.Enabled then return end
    PlayerESP.Enabled = false
    for _, h in pairs(PlayerESP.Highlights) do pcall(function() h:Destroy() end) end
    for _, b in pairs(PlayerESP.Billboards) do pcall(function() b:Destroy() end) end
    for _, c in ipairs(PlayerESP.Connections) do pcall(function() c:Disconnect() end) end
    PlayerESP.Highlights = {}
    PlayerESP.Billboards = {}
    PlayerESP.Connections = {}
end

SpeedCustomizer = {
    Enabled = false, SpeedUI = nil, SpeedValue = 59.5, StealValue = 29.5,
    HeartbeatConn = nil, character = nil, hrp = nil, hum = nil
}

local function setupSpeedCharacter(char)
    SpeedCustomizer.character = char
    SpeedCustomizer.hrp = char:WaitForChild("HumanoidRootPart")
    SpeedCustomizer.hum = char:WaitForChild("Humanoid")
end

local function createSpeedUI()
    local SpeedScreenGui = create("ScreenGui", {Name = "CocoX_SpeedUI", ResetOnSpawn = false, Parent = CoreGui})
    local MainFrame = create("Frame", {
        Name = "SpeedMainFrame", Size = UDim2.new(0,280,0,200), Position = UDim2.new(0.5,-140,0.4,0),
        BackgroundColor3 = Color3.fromRGB(20,25,30), BackgroundTransparency = 0.2, BorderSizePixel = 0,
        Active = true, Draggable = true, Parent = SpeedScreenGui
    })
    if Config.Positions and Config.Positions.SpeedFrame then MainFrame.Position = UDim2.new(unpack(Config.Positions.SpeedFrame)) end
    create("UICorner", {CornerRadius = UDim.new(0,10), Parent = MainFrame})
    create("UIStroke", {Color = Color3.fromRGB(0,150,0), Thickness = 2, Parent = MainFrame})
    local Title = create("TextLabel", {
        Size = UDim2.new(1,0,0,35), Position = UDim2.new(0,15,0,10), BackgroundTransparency = 1,
        Text = "CocoX Speed Customizer", TextColor3 = Color3.fromRGB(0,180,0), TextSize = 16,
        TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.GothamBold, Parent = MainFrame
    })
    local Header = create("Frame", {
        Size = UDim2.new(1,-20,0,45), Position = UDim2.new(0,10,0,55),
        BackgroundColor3 = Color3.fromRGB(0,120,0), BorderSizePixel = 0, Parent = MainFrame
    })
    create("UICorner", {CornerRadius = UDim.new(0,6), Parent = Header})
    local ToggleBtn = create("TextButton", {
        Size = UDim2.new(1,0,1,0), BackgroundTransparency = 1,
        Text = SpeedCustomizer.Enabled and "ON" or "OFF", TextColor3 = Color3.fromRGB(255,255,255),
        TextSize = 20, Font = Enum.Font.GothamBold, Parent = Header
    })
    local function createInputRow(labelText, defaultValue, pos, isSpeed)
        local label = create("TextLabel", {
            Size = UDim2.new(0.6,0,0,35), Position = UDim2.new(0,15,0,pos), BackgroundTransparency = 1,
            Text = labelText, TextColor3 = Color3.fromRGB(200,200,200), TextSize = 15,
            TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.Gotham, Parent = MainFrame
        })
        local box = create("TextBox", {
            Size = UDim2.new(0,90,0,35), Position = UDim2.new(1,-105,0,pos),
            BackgroundColor3 = Color3.fromRGB(30,35,40), Text = tostring(defaultValue),
            TextColor3 = Color3.fromRGB(255,255,255), Font = Enum.Font.GothamBold, TextSize = 15,
            ClearTextOnFocus = false, Parent = MainFrame
        })
        create("UICorner", {CornerRadius = UDim.new(0,4), Parent = box})
        box.FocusLost:Connect(function()
            local num = tonumber(box.Text)
            if num then
                num = math.clamp(num,1,200)
                box.Text = tostring(num)
                if isSpeed then SpeedCustomizer.SpeedValue = num else SpeedCustomizer.StealValue = num end
                saveConfig()
            else
                if isSpeed then box.Text = tostring(SpeedCustomizer.SpeedValue) else box.Text = tostring(SpeedCustomizer.StealValue) end
            end
        end)
        return box
    end
    local SpeedInput = createInputRow("Speed", SpeedCustomizer.SpeedValue, 110, true)
    local StealInput = createInputRow("Steal Spd", SpeedCustomizer.StealValue, 155, false)
    ToggleBtn.MouseButton1Click:Connect(function()
        SpeedCustomizer.Enabled = not SpeedCustomizer.Enabled
        ToggleBtn.Text = SpeedCustomizer.Enabled and "ON" or "OFF"
        Header.BackgroundColor3 = SpeedCustomizer.Enabled and Color3.fromRGB(0,120,0) or Color3.fromRGB(150,30,30)
        saveConfig()
    end)
    local dragSpeed = false
    local startPos
    local startMousePos
    MainFrame.InputBegan:Connect(function(input)
        if LockUIMove then return end
        if input.UserInputType == Enum.UserInputType.MouseButton1 then
            dragSpeed = true
            startPos = MainFrame.Position
            startMousePos = input.Position
            input.Changed:Connect(function()
                if input.UserInputState == Enum.UserInputState.End then dragSpeed = false end
            end)
        end
    end)
    UserInputService.InputChanged:Connect(function(input)
        if dragSpeed and input.UserInputType == Enum.UserInputType.MouseMovement then
            local delta = input.Position - startMousePos
            MainFrame.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + delta.X, startPos.Y.Scale, startPos.Y.Offset + delta.Y)
        end
    end)
    SpeedCustomizer.SpeedUI = {ScreenGui = SpeedScreenGui, ToggleBtn = ToggleBtn, SpeedInput = SpeedInput, StealInput = StealInput, MainFrame = MainFrame, Header = Header}
end

local function enableSpeedCustomizer()
    if SpeedCustomizer.Enabled then return end
    if not SpeedCustomizer.SpeedUI then createSpeedUI() else
        SpeedCustomizer.SpeedUI.ScreenGui.Enabled = true
        if SpeedCustomizer.SpeedUI.SpeedInput then SpeedCustomizer.SpeedUI.SpeedInput.Text = tostring(SpeedCustomizer.SpeedValue) end
        if SpeedCustomizer.SpeedUI.StealInput then SpeedCustomizer.SpeedUI.StealInput.Text = tostring(SpeedCustomizer.StealValue) end
    end
    SpeedCustomizer.Enabled = true
    SpeedCustomizer.SpeedUI.ToggleBtn.Text = "ON"
    SpeedCustomizer.SpeedUI.Header.BackgroundColor3 = Color3.fromRGB(0,120,0)
    if lp.Character then setupSpeedCharacter(lp.Character) end
    lp.CharacterAdded:Connect(setupSpeedCharacter)
    SpeedCustomizer.HeartbeatConn = RunService.Heartbeat:Connect(function()
        if not SpeedCustomizer.Enabled then return end
        if not lp.Character then return end
        local character = lp.Character
        local hrp = character:FindFirstChild("HumanoidRootPart")
        local hum = character:FindFirstChildOfClass("Humanoid")
        if not hrp or not hum then return end
        local moveDir = hum.MoveDirection
        if moveDir.Magnitude > 0 then
            local isSteal = hum.WalkSpeed < 25
            local targetSpeed = isSteal and SpeedCustomizer.StealValue or SpeedCustomizer.SpeedValue
            if targetSpeed then
                hrp.AssemblyLinearVelocity = Vector3.new(moveDir.X * targetSpeed, hrp.AssemblyLinearVelocity.Y, moveDir.Z * targetSpeed)
            end
        end
    end)
end

local function disableSpeedCustomizer()
    if not SpeedCustomizer.Enabled then return end
    SpeedCustomizer.Enabled = false
    if SpeedCustomizer.SpeedUI then
        SpeedCustomizer.SpeedUI.ToggleBtn.Text = "OFF"
        SpeedCustomizer.SpeedUI.Header.BackgroundColor3 = Color3.fromRGB(150,30,30)
    end
    if SpeedCustomizer.HeartbeatConn then SpeedCustomizer.HeartbeatConn:Disconnect() end
    if SpeedCustomizer.SpeedUI then SpeedCustomizer.SpeedUI.ScreenGui.Enabled = false end
end

LaggerV2 = {
    Enabled = false,
    Active = false,
    Config = {
        TableIncrease = isMobile and 50 or 260,
        Tries = 1,
        LoopWaitTime = isMobile and 0.85 or 0.10
    },
    lagLoopConnection = nil,
    gui = nil,
    btn = nil
}

local TARGET_REMOTE_PATH = "RobloxReplicatedStorage.SetPlayerBlockList"

local function resolveRemote(path)
    if not path or path == "" then return nil end
    local obj = game
    local cleaned = path:gsub("^game%.", "")
    for segment in cleaned:gmatch("[^%.]+") do
        if obj then
            obj = obj[segment]
        else
            return nil
        end
    end
    return obj
end

local function getmaxvalue(val)
    local mainvalueifonetable = 499999
    if type(val) ~= "number" then return nil end
    return mainvalueifonetable / (val + 2)
end

local function bomb(tableincrease, tries)
    local maintable = {}
    local spammedtable = {}
    table.insert(spammedtable, {})
    local z = spammedtable[1]
    for i = 1, tableincrease do
        local tableins = {}
        table.insert(z, tableins)
        z = tableins
    end
    local maximum = getmaxvalue(tableincrease) or 9999999
    for i = 1, maximum do
        table.insert(maintable, spammedtable)
        if i % 5000 == 0 then task.wait() end
    end
    local remote = resolveRemote(TARGET_REMOTE_PATH)
    if remote then
        for i = 1, tries do
            pcall(function()
                if remote:IsA("RemoteEvent") or remote:IsA("UnreliableRemoteEvent") then
                    remote:FireServer(maintable)
                elseif remote:IsA("RemoteFunction") then
                    remote:InvokeServer(maintable)
                end
            end)
        end
    end
end

local function startLaggerLoop()
    if LaggerV2.lagLoopConnection then return end
    LaggerV2.lagLoopConnection = task.spawn(function()
        while LaggerV2.Active do
            game:GetService("NetworkClient"):SetOutgoingKBPSLimit(math.huge)
            task.spawn(function()
                bomb(LaggerV2.Config.TableIncrease, LaggerV2.Config.Tries)
            end)
            task.wait(math.max(LaggerV2.Config.LoopWaitTime, 0.05))
        end
        LaggerV2.lagLoopConnection = nil
    end)
end

local function stopLaggerLoop()
    if LaggerV2.lagLoopConnection then
        task.cancel(LaggerV2.lagLoopConnection)
        LaggerV2.lagLoopConnection = nil
    end
end

local function createLaggerUI()
    LaggerV2.gui = Instance.new("ScreenGui")
    LaggerV2.gui.Name = "LaggerV2UI"
    LaggerV2.gui.ResetOnSpawn = false
    LaggerV2.gui.Enabled = false
    LaggerV2.gui.Parent = CoreGui
    LaggerV2.btn = Instance.new("TextButton")
    LaggerV2.btn.Size = UDim2.new(0,120,0,40)
    LaggerV2.btn.Position = UDim2.new(0.5,-60,0.8,0)
    LaggerV2.btn.Text = "Lagger: OFF"
    LaggerV2.btn.Font = Enum.Font.GothamBold
    LaggerV2.btn.TextSize = 14
    LaggerV2.btn.TextColor3 = Color3.new(1,1,1)
    LaggerV2.btn.BackgroundColor3 = Color3.fromRGB(0,160,0)
    LaggerV2.btn.AutoButtonColor = true
    LaggerV2.btn.Parent = LaggerV2.gui
    local uiCorner = Instance.new("UICorner")
    uiCorner.CornerRadius = UDim.new(0,8)
    uiCorner.Parent = LaggerV2.btn
    if Config.Positions and Config.Positions.LaggerBtn then
        LaggerV2.btn.Position = UDim2.new(unpack(Config.Positions.LaggerBtn))
    end
    local dragging, dragInput, dragStart, startPos
    local function update(input)
        local delta = input.Position - dragStart
        LaggerV2.btn.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + delta.X, startPos.Y.Scale, startPos.Y.Offset + delta.Y)
    end
    LaggerV2.btn.InputBegan:Connect(function(input)
        if LockUIMove then return end
        if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
            dragging = true
            dragStart = input.Position
            startPos = LaggerV2.btn.Position
            input.Changed:Connect(function()
                if input.UserInputState == Enum.UserInputState.End then dragging = false end
            end)
        end
    end)
    LaggerV2.btn.InputChanged:Connect(function(input)
        if input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch then dragInput = input end
    end)
    UserInputService.InputChanged:Connect(function(input)
        if input == dragInput and dragging then update(input) end
    end)
    LaggerV2.btn.MouseButton1Click:Connect(function()
        if not LaggerV2.Enabled then return end
        LaggerV2.Active = not LaggerV2.Active
        LaggerV2.btn.Text = LaggerV2.Active and "Lagger: ON" or "Lagger: OFF"
        if LaggerV2.Active then
            startLaggerLoop()
        else
            stopLaggerLoop()
        end
        ToggleStates["Lagger V2 Active"] = LaggerV2.Active
        saveConfig()
    end)
end

local function enableLaggerV2()
    if LaggerV2.Enabled then return end
    LaggerV2.Enabled = true
    LaggerV2.Active = false
    if not LaggerV2.gui then createLaggerUI() end
    LaggerV2.gui.Enabled = true
    if LaggerV2.btn then LaggerV2.btn.Text = "Lagger: OFF" end
end

local function disableLaggerV2()
    if not LaggerV2.Enabled then return end
    LaggerV2.Enabled = false
    LaggerV2.Active = false
    if LaggerV2.gui then LaggerV2.gui.Enabled = false end
    stopLaggerLoop()
end

local Cebo = {Conn = nil, Circle = nil, Align = nil, Attach = nil}
AddToggle("Combat", "Hit Circle", false, function(active)
    if active then
        local char = lp.Character or lp.CharacterAdded:Wait()
        local hrp = char:WaitForChild("HumanoidRootPart")
        Cebo.Attach = Instance.new("Attachment", hrp)
        Cebo.Align = Instance.new("AlignOrientation", hrp)
        Cebo.Align.Attachment0 = Cebo.Attach
        Cebo.Align.Mode = Enum.OrientationAlignmentMode.OneAttachment
        Cebo.Align.RigidityEnabled = true
        Cebo.Circle = create("Part", {
            Shape = Enum.PartType.Cylinder, Material = Enum.Material.Neon,
            Size = Vector3.new(0.05,14.5,14.5), Color = Color3.new(1,0,0),
            CanCollide = false, Massless = true, Parent = Workspace
        })
        local weld = Instance.new("Weld")
        weld.Part0 = hrp
        weld.Part1 = Cebo.Circle
        weld.C0 = CFrame.new(0,-1,0) * CFrame.Angles(0,0,math.rad(90))
        weld.Parent = Cebo.Circle
        Cebo.Conn = RunService.RenderStepped:Connect(function()
            if AutoPlay.Enabled and AutoPlay.Active then return end
            if BatAimbot.Enabled and BatAimbot.Active then return end
            local target, dmin = nil, 7.25
            for _, p in ipairs(Players:GetPlayers()) do
                if p ~= lp and p.Character and p.Character:FindFirstChild("HumanoidRootPart") then
                    local d = (p.Character.HumanoidRootPart.Position - hrp.Position).Magnitude
                    if d <= dmin then target = p.Character.HumanoidRootPart dmin = d end
                end
            end
            if target then
                char.Humanoid.AutoRotate = false
                Cebo.Align.Enabled = true
                Cebo.Align.CFrame = CFrame.lookAt(hrp.Position, Vector3.new(target.Position.X, hrp.Position.Y, target.Position.Z))
                local t = char:FindFirstChild("Bat") or char:FindFirstChild("Medusa")
                if t then t:Activate() end
            else
                Cebo.Align.Enabled = false
                char.Humanoid.AutoRotate = true
            end
        end)
    else
        if Cebo.Conn then Cebo.Conn:Disconnect() end
        if Cebo.Circle then Cebo.Circle:Destroy() end
        if Cebo.Align then Cebo.Align:Destroy() end
        if Cebo.Attach then Cebo.Attach:Destroy() end
        if lp.Character and lp.Character:FindFirstChild("Humanoid") then lp.Character.Humanoid.AutoRotate = true end
    end
end)

AddToggle("Combat", "Lock", false, function(v) if v then enableBatAimbot() else disableBatAimbot() end end)
AddToggle("Combat", "Auto Bat", false, function(v) if v then enableAutoBat() else disableAutoBat() end end)
AddToggle("Combat", "Auto Medusa", false, function(v) if v then enableAutoMedusa() else disableAutoMedusa() end end)
AddToggle("Combat", "Auto Steal", false, function(v) if v then enableAutoSteal() else disableAutoSteal() end end)
AddToggle("Combat", "Speed Customizer", false, function(v) if v then enableSpeedCustomizer() else disableSpeedCustomizer() end end)
AddToggle("Combat", "Inf Jump", false, function(v) if v then enableInfJump() else disableInfJump() end end)

AddToggle("Combat", "Auto Tp", false, function(v)
    if v then
        if ToggleStates["Manual TP"] then
            ToggleStates["Manual TP"] = false
            disableManualTp()
            for _, row in pairs(Pages["Combat"]:GetChildren()) do
                if row:IsA("Frame") then
                    local label = row:FindFirstChild("TextLabel")
                    if label and label.Text == "Manual TP" then
                        local tglBg = row:FindFirstChild("Frame")
                        if tglBg then
                            local circle = tglBg:FindFirstChild("Frame")
                            if circle then
                                tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                circle.Position = UDim2.new(0.1,0,0.1,0)
                            end
                        end
                        local statusLabel = nil
                        for _, child in ipairs(row:GetChildren()) do
                            if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                        end
                        if statusLabel then statusLabel.Text = "OFF" end
                        break
                    end
                end
            end
        end
        enableAutoTp()
    else
        disableAutoTp()
    end
end)

AddToggle("Combat", "Manual TP", false, function(v)
    if v then
        if ToggleStates["Auto Tp"] then
            ToggleStates["Auto Tp"] = false
            disableAutoTp()
            for _, row in pairs(Pages["Combat"]:GetChildren()) do
                if row:IsA("Frame") then
                    local label = row:FindFirstChild("TextLabel")
                    if label and label.Text == "Auto Tp" then
                        local tglBg = row:FindFirstChild("Frame")
                        if tglBg then
                            local circle = tglBg:FindFirstChild("Frame")
                            if circle then
                                tglBg.BackgroundColor3 = Color3.fromRGB(40,45,55)
                                circle.Position = UDim2.new(0.1,0,0.1,0)
                            end
                        end
                        local statusLabel = nil
                        for _, child in ipairs(row:GetChildren()) do
                            if child:IsA("TextLabel") and child ~= label then statusLabel = child break end
                        end
                        if statusLabel then statusLabel.Text = "OFF" end
                        break
                    end
                end
            end
        end
        enableManualTp()
    else
        disableManualTp()
    end
end)

AddToggle("Protect", "Optimizer", false, function(v)
    if v then
        Workspace.Terrain.WaterWaveSize = 0
        game:GetService("Lighting").GlobalShadows = false
        for _, obj in pairs(game:GetDescendants()) do
            if obj:IsA("BasePart") then obj.Material = Enum.Material.Plastic
            elseif obj:IsA("Decal") then obj.Transparency = 1 end
        end
    end
end)

AddToggle("Protect", "Anti-Ragdoll", false, function(v) if v then enableAntiRagdoll() else disableAntiRagdoll() end end)

local AntiEffects = {Enabled = false, DisabledRemotes = {}, Watcher = nil, Keywords = {"effect","vfx","fx","particle","camera","shake","blur","flash","visual","ui","item"}}
AddToggle("Protect", "Anti Bee & Disco", false, function(v)
    AntiEffects.Enabled = v
    if v then
        AntiEffects.Watcher = ReplicatedStorage.DescendantAdded:Connect(function(r)
            if AntiEffects.Enabled and r:IsA("RemoteEvent") then
                for _, k in pairs(AntiEffects.Keywords) do
                    if r.Name:lower():find(k) then
                        for _, c in pairs(getconnections(r.OnClientEvent)) do
                            if c.Disable then c:Disable() end
                        end
                        break
                    end
                end
            end
        end)
    else
        if AntiEffects.Watcher then AntiEffects.Watcher:Disconnect() end
    end
end)

AddToggle("Protect", "Auto Play", false, function(v) if v then enableAutoPlay() else disableAutoPlay() end end)
AddToggle("Protect", "Walk Fling", false, function(v) if v then enableWalkFlingToggle() else disableWalkFlingToggle() end end)
AddToggle("Protect", "Drop", false, function(v) if v then enableDrop() else disableDrop() end end)
AddToggle("Protect", "Tp Down", false, function(v) if v then enableTpDown() else disableTpDown() end end)
AddToggle("Protect", "Lagger V2", false, function(v) if v then enableLaggerV2() else disableLaggerV2() end end)

AddToggle("Visual", "Xray Base", false, function(v) if v then enableXrayBase() else disableXrayBase() end end)
AddToggle("Visual", "No Anim", false, function(v) if v then enableNoAnim() else disableNoAnim() end end)
AddToggle("Visual", "Player ESP", false, function(v) if v then enableESP() else disableESP() end end)
AddToggle("Visual", "No Player Collision", false, function(v) if v then enableNoPlayerCollision() else disableNoPlayerCollision() end end)
AddToggleWithButton("Visual", "Float", false, function(v) if v then enableFloat() else disableFloat() end end)
AddToggleWithButton("Visual", "Show Speed Visualization", false, function(v) if v then enableSpeedVisual() else disableSpeedVisual() end end)
AddToggleWithButton("Visual", "Fov", false, function(v) if v then enableFov() else disableFov() end end)
AddToggle("Settings", "Lock UI Positions", false, function(v) LockUIMove = v end)
AddToggleWithButton("Settings", "Taunt", false, function(v) if v then enableTaunt() else disableTaunt() end end)
AddInput("Settings", "Steal Radius", AutoSteal.STEAL_RADIUS, 1, 20, function(value) AutoSteal.STEAL_RADIUS = value saveConfig() end)
AddInput("Settings", "Steal Duration", AutoSteal.STEAL_DURATION, 0.1, 2, function(value) AutoSteal.STEAL_DURATION = value saveConfig() end)
AddKeybind("Keys", "Toggle Lock", "ToggleLock", "F1")
AddKeybind("Keys", "Toggle AutoPlay", "ToggleAutoPlay", "F2")
AddKeybind("Keys", "Drop", "Drop", "F3")
AddKeybind("Keys", "Manual TP", "ManualTP", "F4")
AddKeybind("Keys", "Taunt", "Taunt", "F5")
AddKeybind("Keys", "Float", "Float", "F6")
AddKeybind("Keys", "Tp Down", "TpDown", "F7")
AddKeybind("Keys", "Toggle Lagger", "ToggleLagger", "F8")
AddButton("Settings", "Save Config", function(btn) saveConfig() btn.Text = "Saved!" task.wait(1) btn.Text = "Save Config" end)
AddButton("Settings", "Reset", function(btn) resetConfig() btn.Text = "Reset!" task.wait(1) btn.Text = "Reset" end)

local function applyExtraConfig()
    if Config.Other then
        SpeedCustomizer.Enabled = Config.Other.SpeedEnabled or false
        AutoPlay.Enabled = Config.Other.AutoPlayEnabled or false
        AutoPlay.Active = Config.Other.AutoPlayActive or false
        AutoPlay.WasActive = Config.Other.AutoPlayWasActive or false
        AutoTp.Enabled = Config.Other.AutoTpEnabled or false
        BatAimbot.Enabled = Config.Other.BatAimbotEnabled or false
        BatAimbot.Active = Config.Other.BatAimbotActive or false
        WalkFling.Enabled = Config.Other.WalkFlingEnabled or false
        WalkFling.Active = Config.Other.WalkFlingActive or false
        Drop.Enabled = Config.Other.DropEnabled or false
        ManualTp.Enabled = Config.Other.ManualTpEnabled or false
        Float.Enabled = Config.Other.FloatEnabled or false
        Taunt.Enabled = Config.Other.TauntEnabled or false
        SpeedVisual.Enabled = Config.Other.SpeedVisualEnabled or false
        Fov.Enabled = Config.Other.FovEnabled or false
        AntiRagdoll.Enabled = Config.Other.RagdollEnabled or false
        AutoSteal.Enabled = Config.Other.AutoStealEnabled or false
        NoPlayerCollision.Enabled = Config.Other.NoPlayerCollisionEnabled or false
        AutoBat.Enabled = Config.Other.AutoBatEnabled or false
        AutoMedusa.Enabled = Config.Other.AutoMedusaEnabled or false
    end
    if Config.Speeds then
        SpeedCustomizer.SpeedValue = Config.Speeds.Speed or 59.5
        SpeedCustomizer.StealValue = Config.Speeds.Steal or 29.5
        if SpeedCustomizer.SpeedUI then
            if SpeedCustomizer.SpeedUI.SpeedInput then SpeedCustomizer.SpeedUI.SpeedInput.Text = tostring(SpeedCustomizer.SpeedValue) end
            if SpeedCustomizer.SpeedUI.StealInput then SpeedCustomizer.SpeedUI.StealInput.Text = tostring(SpeedCustomizer.StealValue) end
        end
    end
    if Config.Lagger and LaggerV2 then
        LaggerV2.Enabled = Config.Lagger.Enabled or false
        LaggerV2.Active = Config.Lagger.Active or false
        if LaggerV2.Enabled then enableLaggerV2() end
        if LaggerV2.Active then
            if LaggerV2.btn then LaggerV2.btn.Text = "Lagger: ON" end
            startLaggerLoop()
        end
    end
    if ToggleStates["Speed Customizer"] and SpeedCustomizer.Enabled then enableSpeedCustomizer() end
    if ToggleStates["Auto Play"] and AutoPlay.Enabled then enableAutoPlay() if AutoPlay.Active then AutoPlay.btn.Text = "AutoPlay: ON" end end
    if ToggleStates["Auto Tp"] and AutoTp.Enabled then enableAutoTp() end
    if ToggleStates["Manual TP"] and ManualTp.Enabled then enableManualTp() end
    if ToggleStates["Lock"] and BatAimbot.Enabled then enableBatAimbot() if BatAimbot.Active then BatAimbot.btn.Text = "Lock: ON" end end
    if ToggleStates["Auto Bat"] and AutoBat.Enabled then enableAutoBat() end
    if ToggleStates["Auto Medusa"] and AutoMedusa.Enabled then enableAutoMedusa() end
    if ToggleStates["Walk Fling"] and WalkFling.Enabled then enableWalkFlingToggle() if WalkFling.Active then WalkFling.btn.Text = "WalkFling: ON" enableWalkFling() end end
    if ToggleStates["Drop"] and Drop.Enabled then enableDrop() end
    if ToggleStates["Float"] and Float.Enabled then enableFloat() end
    if ToggleStates["Taunt"] and Taunt.Enabled then enableTaunt() end
    if ToggleStates["Show Speed Visualization"] and SpeedVisual.Enabled then enableSpeedVisual() end
    if ToggleStates["Fov"] and Fov.Enabled then enableFov() end
    if ToggleStates["Anti-Ragdoll"] and AntiRagdoll.Enabled then enableAntiRagdoll() end
    if ToggleStates["Auto Steal"] and AutoSteal.Enabled then enableAutoSteal() end
    if ToggleStates["No Player Collision"] and NoPlayerCollision.Enabled then enableNoPlayerCollision() end
    if ToggleStates["Tp Down"] and TpDown.Enabled then enableTpDown() end
    if ToggleStates["Lagger V2"] and LaggerV2.Enabled then enableLaggerV2() end
end

applyExtraConfig()

local function drag(f)
    local d, ds, sp
    f.InputBegan:Connect(function(i)
        if LockUIMove then return end
        if i.UserInputType == Enum.UserInputType.MouseButton1 or i.UserInputType == Enum.UserInputType.Touch then
            d = true
            ds = i.Position
            sp = f.Position
        end
    end)
    UserInputService.InputChanged:Connect(function(i)
        if d and (i.UserInputType == Enum.UserInputType.MouseMovement or i.UserInputType == Enum.UserInputType.Touch) then
            local delta = i.Position - ds
            f.Position = UDim2.new(sp.X.Scale, sp.X.Offset + delta.X, sp.Y.Scale, sp.Y.Offset + delta.Y)
        end
    end)
    f.InputEnded:Connect(function(i)
        if i.UserInputType == Enum.UserInputType.MouseButton1 or i.UserInputType == Enum.UserInputType.Touch then d = false end
    end)
end
drag(MainFrame)
drag(ToggleIcon)
ToggleIcon.MouseButton1Click:Connect(function() MainFrame.Visible = not MainFrame.Visible end)

ContextActionService:BindAction("ToggleLagger", function(actionName, inputState, inputObject)
    if inputState == Enum.UserInputState.Begin and LaggerV2.Enabled then
        LaggerV2.Active = not LaggerV2.Active
        if LaggerV2.btn then LaggerV2.btn.Text = LaggerV2.Active and "Lagger: ON" or "Lagger: OFF" end
        if LaggerV2.Active then startLaggerLoop() else stopLaggerLoop() end
        ToggleStates["Lagger V2 Active"] = LaggerV2.Active
        saveConfig()
    end
end, false, Keybinds["ToggleLagger"] and Enum.KeyCode[Keybinds["ToggleLagger"]] or Enum.KeyCode.F8)