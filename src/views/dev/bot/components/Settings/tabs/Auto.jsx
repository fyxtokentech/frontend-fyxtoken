import React, { useCallback, useEffect, useState } from "react";
import {
  Box,
  Typography,
  Checkbox,
  FormControlLabel,
  Switch,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Slider,
  Grid,
  TextField,
  InputAdornment,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import { showError, showSuccess } from "@jeff-aporta/camaleon";
import { HTTPGET_AUTOMATION_CONFIG, HTTPPOST_AUTOMATION_CONFIG } from "@api";
import { TitleTab } from "./_repetitive";
import { driverPanelRobot } from "../../../bot.driver.js";

const DEFAULT_CONFIG = {
  auto_op_enabled: true,
  intermediate_buy_percent: 5,
  automatic_rebuy_percent: 3,
  progressive_accumulation_enabled: true,
  progressive_accumulation_percent: 40,
  target_sale: "10",
  target_buy: "40000",
};

const toConfig = (saved) => ({
  auto_op_enabled: saved.auto_op_enabled,
  intermediate_buy_percent: saved.intermediate_buy_percent,
  automatic_rebuy_percent: saved.automatic_rebuy_percent,
  progressive_accumulation_enabled: saved.progressive_accumulation_enabled,
  progressive_accumulation_percent: saved.progressive_accumulation_percent,
  target_sale: String(saved.target_sale),
  target_buy: String(saved.target_buy),
});

export function AutomatizacionView() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [expanded, setExpanded] = useState("intermediate");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [coinId, setCoinId] = useState(() => driverPanelRobot.getIdCoin());
  const [coinLabel, setCoinLabel] = useState("");

  useEffect(() => {
    const syncCoin = () => {
      const id = driverPanelRobot.getIdCoin();
      const coin = driverPanelRobot.getCoinsToOperate().find((item) => String(item.id) === String(id));
      setCoinId(id);
      setCoinLabel(coin ? `${coin.name || coin.symbol} (${coin.symbol || coin.id})` : `Moneda ${id || ""}`);
    };
    const onCoinChange = () => syncCoin();
    syncCoin();
    driverPanelRobot.addLinkIdCoin(onCoinChange);
    return () => driverPanelRobot.removeLinkIdCoin(onCoinChange);
  }, []);

  const userId = window.currentUser?.user_id;

  useEffect(() => {
    let active = true;
    const requestedCoinId = String(coinId);
    setLoading(true);
    setConfig(DEFAULT_CONFIG);
    if (!userId || !coinId) {
      setLoading(false);
      return () => { active = false; };
    }

    HTTPGET_AUTOMATION_CONFIG({
      user_id: userId,
      id_coin: coinId,
      successful: (saved) => {
        if (active && String(saved.id_coin) === requestedCoinId) {
          setConfig(toConfig(saved));
        }
      },
      failure: (error) => {
        if (active && error?.status !== 404 && error?.data?.status !== 404) {
          console.error("No se pudo cargar la configuración de automatización", error);
          showError("No se pudo cargar la configuración de automatización");
        }
      },
    }).finally(() => {
      if (active && String(driverPanelRobot.getIdCoin()) === requestedCoinId) setLoading(false);
    });

    return () => { active = false; };
  }, [userId, coinId]);

  const persist = useCallback(async (next) => {
    if (!userId || !coinId) {
      showError("Selecciona una moneda antes de guardar la automatización");
      return;
    }
    setSaving(true);
    setSaveError(false);
    try {
      const result = await HTTPPOST_AUTOMATION_CONFIG({
        payload: {
          user_id: userId,
          id_coin: Number(coinId),
          ...next,
          target_sale: Number(next.target_sale),
          target_buy: Number(next.target_buy),
        },
        successful: () => {},
        failure: (error, reject) => reject(error),
      });
      if (result?.$status === "error") throw new Error(result.message || "Error al guardar");
      showSuccess("Automatización guardada");
    } catch (error) {
      setSaveError(true);
      showError("No se pudo guardar la configuración de automatización");
      console.error("No se pudo guardar la configuración de automatización", error);
    } finally {
      setSaving(false);
    }
  }, [userId, coinId]);

  const updateConfig = (key, value, save = true) => {
    const next = { ...config, [key]: value };
    setConfig(next);
    if (!save) return;
    if (key === "target_sale" || key === "target_buy") {
      if (value === "" || !Number.isFinite(Number(value)) || Number(value) < 0) return;
    }
    persist(next);
  };

  const handleAccordion = (panel) => (_, isExpanded) => setExpanded(isExpanded ? panel : false);

  return (
    <Box sx={{ p: 2 }}>
      <TitleTab
        variant="h5"
        title={<>Configuración de Automatización <AutoFixHighIcon /></>}
      />
      <Typography variant="subtitle2" sx={{ mb: 2 }}>Moneda: {coinLabel || `ID ${coinId || "—"}`}</Typography>
      <Box sx={{ opacity: loading ? 0.6 : 1, pointerEvents: loading ? "none" : "auto" }}>
        <FormControlLabel
          control={<Switch checked={config.auto_op_enabled} onChange={(e) => updateConfig("auto_op_enabled", e.target.checked)} size="small" disabled={loading || saving} />}
          label={`Auto-Op: ${config.auto_op_enabled ? "Activado" : "Desactivado"}`}
        />
        <Accordion expanded={expanded === "intermediate"} onChange={handleAccordion("intermediate")}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography>Compras Intermedias ({config.intermediate_buy_percent}%)</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Slider value={config.intermediate_buy_percent} onChange={(_, value) => updateConfig("intermediate_buy_percent", value, false)} onChangeCommitted={(_, value) => updateConfig("intermediate_buy_percent", value)} min={0} max={100} step={0.1} valueLabelDisplay="auto" size="small" disabled={loading || saving} />
          </AccordionDetails>
        </Accordion>
        <Accordion expanded={expanded === "retro"} onChange={handleAccordion("retro")}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography>Recompras Automáticas ({config.automatic_rebuy_percent}%)</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Slider value={config.automatic_rebuy_percent} onChange={(_, value) => updateConfig("automatic_rebuy_percent", value, false)} onChangeCommitted={(_, value) => updateConfig("automatic_rebuy_percent", value)} min={0} max={100} step={0.1} valueLabelDisplay="auto" size="small" disabled={loading || saving} />
          </AccordionDetails>
        </Accordion>
        <Accordion expanded={expanded === "progressive"} onChange={handleAccordion("progressive")}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography>Acumulación Progresiva ({config.progressive_accumulation_percent}%)</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <FormControlLabel
              control={<Checkbox checked={config.progressive_accumulation_enabled} onChange={(e) => updateConfig("progressive_accumulation_enabled", e.target.checked)} size="small" disabled={loading || saving} />}
              label="Acumulación Activa"
            />
            <Slider value={config.progressive_accumulation_percent} onChange={(_, value) => updateConfig("progressive_accumulation_percent", value, false)} onChangeCommitted={(_, value) => updateConfig("progressive_accumulation_percent", value)} min={0} max={100} step={0.1} valueLabelDisplay="auto" size="small" sx={{ mt: 2 }} disabled={loading || saving} />
          </AccordionDetails>
        </Accordion>
        <Grid container spacing={2} sx={{ mt: 2 }}>
          <Grid item xs={6}>
            <TextField fullWidth type="number" size="small" label="Meta de Venta" value={config.target_sale} onChange={(e) => updateConfig("target_sale", e.target.value, false)} onBlur={() => updateConfig("target_sale", config.target_sale)} onKeyDown={(e) => e.key === "Enter" && updateConfig("target_sale", config.target_sale)} inputProps={{ min: 0, step: "any" }} disabled={loading || saving} helperText="Ganancia objetivo." />
          </Grid>
          <Grid item xs={6}>
            <TextField fullWidth type="number" size="small" label="Meta de Compra" value={config.target_buy} onChange={(e) => updateConfig("target_buy", e.target.value, false)} onBlur={() => updateConfig("target_buy", config.target_buy)} onKeyDown={(e) => e.key === "Enter" && updateConfig("target_buy", config.target_buy)} inputProps={{ min: 0, step: "any" }} InputProps={{ endAdornment: <InputAdornment position="end">USDT</InputAdornment> }} disabled={loading || saving} helperText="Precio de reentrada." />
          </Grid>
        </Grid>
        <Typography variant="caption" color={saveError ? "error" : "text.secondary"} aria-live="polite">
          {saving ? "Guardando cambios…" : saveError ? "No se guardaron los cambios." : "Los cambios se guardan automáticamente."}
        </Typography>
      </Box>
    </Box>
  );
}
