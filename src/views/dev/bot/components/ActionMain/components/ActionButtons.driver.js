import React, { useState, Component } from "react";
import { DriverComponent } from "@jeff-aporta/camaleon";
import PauseIcon from "@mui/icons-material/Pause";
import ReplayIcon from "@mui/icons-material/Replay";

import { driverPanelRobot } from "../../../bot.driver.js";
import { driverCoinsOperating } from "./CoinsOperating.driver.js";

export const driverActionButtons = DriverComponent({
  idDriver: "bot-action-buttons",
  autoOpEnabled: {
    isBoolean: true,
    value: false,
    mapCase: {
      autoOpColor: {
        true: () => "success",
        false: () => "primary",
      },
      autoOpLabel: {
        true: () => "Auto-op activado",
        false: () => "Auto-op desactivado",
      },
    },
  },
  disableToggler() {
    return !!(
      this.disableGeneral() || driverPanelRobot.isCurrencyInCoinsToDelete()
    );
  },
  disableOperate() {
    return !!(
      this.disableToggler() || driverPanelRobot.isCurrencyInCoinsOperating()
    );
  },
  disableStoper() {
    return !!(
      this.disableToggler() ||
      driverPanelRobot.isEmptyCoinsOperating() ||
      !driverPanelRobot.isCurrencyInCoinsOperating()
    );
  },
  disableGeneral() {
    return !driverPanelRobot.existsCurrency();
  },

  loadingGeneral() {
    const actualCurrency = driverPanelRobot.getCurrency();
    return !!(
      !actualCurrency ||
      driverPanelRobot.isPendingInCoinsToDelete(actualCurrency) ||
      driverCoinsOperating.getActionInProcess() ||
      driverPanelRobot.getLoadingCoinsToOperate()
    );
  },
  paused: {
    isBoolean: true,
    mapCase: {
      textTooltipPause: {
        false: () => `Pausar la operación (${driverPanelRobot.getCurrency()})`,
        true: () => `Reanudar la operación (${driverPanelRobot.getCurrency()})`,
      },
      textButtonPause: {
        false: () => "Pausar",
        true: () => "Reanudar",
      },
      colorButtonPause: {
        false: () => "warning",
        true: () => "toSafety50",
      },
      iconButtonPause: {
        false: () => <PauseIcon fontSize="small" />,
        true: () => <ReplayIcon fontSize="small" />,
      },
    },
  },
});
