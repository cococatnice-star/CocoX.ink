--[[
        WARNING: Heads up! This script has not been verified by ScriptBlox. Use at your own risk!
]]
local moneyPath = game:GetService("Workspace").Ignored.Drop
getgenv().Enabled = true -- Toggle it on or off

-- No seats so they dont block it ofc.
for i,v in pairs(workspace:GetChildren()) do
   if v:IsA("Seat") or v:IsA("VehicleSeat") then
       v:Destroy()
    end
end
-- Autofarm
while wait() and getgenv().Enabled == true do
    for i,v in pairs(moneyPath:GetChildren()) do
       local clickDetector = v:FindFirstChildWhichIsA("ClickDetector")
       if clickDetector then
           local CFrameEnd = v.CFrame
           local Time = 3 -- Time in seconds
           local tween =  game:GetService("TweenService"):Create(game.Players.LocalPlayer.Character.HumanoidRootPart, TweenInfo.new(Time), {CFrame = CFrameEnd})
           tween:Play()
           tween.Completed:Wait()
           fireclickdetector(clickDetector)
        end
    end
end
