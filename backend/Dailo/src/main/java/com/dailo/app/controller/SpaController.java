package com.dailo.app.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
public class SpaController {

    @RequestMapping(value = {"/", "/expenses", "/fixed-costs", "/report", "/emergency", "/settings", "/todo", "/planner-board", "/running", "/habits", "/login", "/signup", "/my", "/notices", "/notices/{id}", "/admin", "/admin/members", "/admin/notices", "/admin/settings", "/admin/logs", "/invest", "/invest/settings", "/invest/records", "/invest/diary", "/invest/analytics", "/preferences", "/allocation", "/savings", "/accounts", "/assets", "/cash"})
    public String forward() {
        return "forward:/index.html";
    }
}
