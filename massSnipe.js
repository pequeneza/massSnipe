javascript:
var currentFields = 0;
/ Default to your own currently active village /
var defaultCoords = game_data.village.coord;
/ Default to midnight of next day /
var defaultDate;

function fnExtractCoords(src) {
    var vv = src.match(/\d+\|\d+/ig);
    return (vv ? vv[vv.length - 1] : null);
}
function fnCalculateDistance(to, from) {
    var target = fnExtractCoords(to).match(/(\d+)\|(\d+)/);
    var source = fnExtractCoords(from).match(/(\d+)\|(\d+)/);
    var fields = Math.sqrt(Math.pow(source[1] - target[1], 2) + Math.pow(source[2] - target[2], 2));
    return fields;
}
function fnDebugLog(msg) { win.$("body").append("<span>" + msg + "</span><br/>"); }
/ sendMethod = "GET" || "POST", params = json, type = xml,json,text /
function fnAjaxRequest(url, sendMethod, params, type) {
    var error = null, payload = null;
    win.$.ajax({
        "async": false,
        "url": url,
        "data": params,
        "dataType": type,
        "type": String(sendMethod || "GET").toUpperCase(),
        "error": function (req, status, err) { error = "ajax: " + status; },
        "success": function (data, status, req) { payload = data; }
    });
    if (error) {
        throw (error);
    }
    return payload;
}
function fnCreateConfig(name) { return win.$(fnAjaxRequest("/interface.php", "GET", { "func": name }, "xml")).find("config"); }
function fnCreateUnitConfig() { return fnCreateConfig("get_unit_info"); }
function fnCreateWorldConfig() { return fnCreateConfig("get_config"); }
function fnCalculateLaunchTime(source, target, unit, landingTime,sigilPercentage) {
    var distance = fnCalculateDistance(target, source);
    var unitSpeed = unitConfig.find(unit + " speed").text();
    var sigilRatio = sigilPercentage / 100;
    / Convert minutes to milli-seconds /
    var unitTime = distance * unitSpeed * msPerMin / sigilRatio;
    / Truncate milli-second portion of the time /
    var launchTime = new Date();
    launchTime.setTime(Math.round((landingTime.getTime() - unitTime) / msPerSec) * msPerSec);
    return launchTime;
}
function fnWriteCookie(ele) {
    var snipeConfig = "";
    win.$("#combined_table tr:first th img[src*=unit_]").each(function (i, e) {
        snipeConfig += win.$("#view_" + e.src.match(/unit\_(.+)\.png?/i)[1]).is(':checked') ? "1" : "0";
    });
    var cookie_date = new Date(2099, 11, 11);
    win.document.cookie = '$snipe=' + snipeConfig + ';expires=' + cookie_date.toGMTString();
}
function fnInjectUnits() {
    var twCookie = win.document.cookie.match(/\$snipe\=([0|1]*)/i);
    if (twCookie) {
        twCookie = twCookie[1];
        for (var ii = 0; ii < twCookie.length; ii++) {
        }
    }
    win.$("#combined_table tr:first th img[src*=unit_]").each(function (i, e) {
        if (this.parentNode.nodeName == "A") {
            win.$('<input type="checkbox" ' + ((!twCookie || (twCookie[i] == "1")) ? 'checked="true"' : '') + ' id="view_' + e.src.match(/unit\_(.+)\.png?/i)[1] + '" OnClick="fnWriteCookie(this);"/>').insertBefore(win.$(this.parentNode));
        }
        else {
            win.$('<input type="checkbox" ' + ((!twCookie || (twCookie[i] == "1")) ? 'checked="true"' : '') + ' id="view_' + e.src.match(/unit\_(.+)\.png?/i)[1] + '" OnClick="fnWriteCookie(this);"/>').insertBefore(win.$(this));
        }
    });
    win.$("#combined_table tr:first th:has(img[src*=unit_])").attr("style", "background-color:yellow");
}
function fnExtractUnits() {
    var units = [];
    win.$("#combined_table tr:first th img[src*=unit_]").each(function (i, e) {
        units.push(e.src.match(/unit\_(.+)\.png?/i)[1]);
    });
    return units;
}

function addInput() {
    if (currentFields % 2 == 0) {
        tempClass = "row_b";
    }
    else {
        tempClass = "row_a";
    }
    $("#removeRow"+currentFields).remove();
    currentFields++;
    $("#addButton").before(`
    <tr id="row${currentFields}" class="${tempClass}" style="height:3em">
        <td><input id="snipe_coord${currentFields}" value="${defaultCoords}" class="text-input inactive" size="7" onFocus="this.select()" /></td>
        <td><input id="arrival_time${currentFields}" size="25" class="text-input inactive" value="${defaultDate}" onFocus="this.select()" /></td>
        <td><input id="sigil${currentFields}" size="4" class="text-input inactive" value="100" onFocus="this.select()" /> %</td>
        <td><center><input id="removeRow${currentFields}" type="button" class="btn evt-cancel-btn btn-confirm-no" value="Remove" onClick="removeRow(this)" /></center></td>
    </tr>
    `);

    
}
function createMenu() {
    / Perform the injection /
    fnInjectUnits();
    $("#contentContainer").prepend(`
    <table class="vis" id="villageList" style="width:600px">
        <tr style="height:3em"><th>Target village:</th><th>Hit time</th><th>Sigil speed</th></tr>
        <tr id="addButton" style="height:3em">
            <td colspan="3"><center><a href="javascript:void(0);" class="add_button" title="Add field"><img src="graphic/plus.png" width="20" height="20"/></a></center></td>
        </tr>
        <tr id="sendRow" style="height:3em"><td colspan="3"><center><input type="button" class="btn btn-confirm-yes" value="Go" onClick="fnCalculateBackTime()" /></center></td></tr>
    </table>
    `);
    $(".add_button").click(function () {
        addInput();
    });

    $("#villageList").after(`<div id="snipe_output"></div>`);
}


function removeRow(el)
{
    currentFields--;
    $(el).closest('tr').remove();
    $("#row"+currentFields).append(`<td><center><input id="removeRow${currentFields}" type="button" class="btn evt-cancel-btn btn-confirm-no" value="Remove" onClick="removeRow(this)" /></center></td>`);
}


function fnCalculateBackTime() {
    var srcHTML = "";
    srcHTML += "<br/>";
    srcHTML += "<span>Sass\'s Snipe Calculator</span>";
    srcHTML += "<br/>";
    srcHTML += "<span><sub>Credit to Fluffy88 and dalesmckay for part of the code</sub><hr></span>";
    var worldConfig = fnCreateWorldConfig();
    var hasChurch = worldConfig && parseInt(worldConfig.find("game church").text() || "0", 10);
    /*var arrivalTime = new Date(win.$("#arrival_time").attr("value").split(":").slice(0,3).join(":"));
    var target = win.$("#snipe_coord").attr("value");*/
    for (let i = 0; i < currentFields; i++) {
        var arrivalInput = document.getElementById("arrival_time" + (i+1)).value;
		var timeParts = arrivalInput.split(":").slice(0, 3).map(Number);
		var now = new Date();
		var arrivalTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), timeParts[0] || 0, timeParts[1] || 0, timeParts[2] || 0);
        var target = document.getElementById("snipe_coord" +  (i+1)).value.match(/\d+\|\d+/)[0];
        var sigilPercentage=document.getElementById("sigil" +  (i+1)).value;
        var serverTimeHtml = win.$("#serverTime").html() || "00:00:00";
		var serverDateHtml = win.$("#serverDate").html() || "";
		var timeMatches = serverTimeHtml.match(/\d+/g) || ["0", "0", "0"];
		var dateMatches = serverDateHtml.match(/\d+/g) || [];
		var serverStr;
		if (dateMatches.length >= 3) {
		  serverStr = dateMatches[1] + "/" + dateMatches[0] + "/" + dateMatches[2] + " " + timeMatches.slice(0,3).join(":");
		} else {
		  // Fallback: browser's current date + server time (handles missing #serverDate)
		  var now = new Date();
		  serverStr = (now.getMonth() + 1) + "/" + now.getDate() + "/" + now.getFullYear() + " " + timeMatches.slice(0,3).join(":");
		}
		serverTime = new Date(serverStr);
        var output = [];
        var ii, troop_count, source, launchTime;
        var units = fnExtractUnits();
        / Loop through your own villages /
        win.$("#combined_table tr:gt(0)").each(function (i, e) {
            source = fnExtractCoords($(this).find("td:eq(1)").html());
            if (source != target) {
                var isVisible = false;
                / Process Each Unit /
                for (ii = 0; ii < units.length; ii++) {
                    if (win.$("#view_" + units[ii]).is(':checked')) {
                        troop_count = parseInt($(this).find("td:eq(" + (ii + (hasChurch ? 9 : 8)) + ")").text(), 10);
                        / Do we have Units currently Available /
                        if (troop_count > 0) {
                            launchTime = fnCalculateLaunchTime(source, target, units[ii], arrivalTime,sigilPercentage);
                            / Cache Units that can reach the target on time /
                            if (launchTime.getTime() > serverTime.getTime()) {
                                isVisible = true;
                                output.push([launchTime.getTime(), "Send " + units[ii] + "(" + troop_count + ") from [coord]" + source + "[/coord] to [coord]" + target + "[/coord] at " + launchTime.toString().replace(/(\d*:\d*:\d*)(.*)/i, "$1"), e]);
                            }
                        }
                    }
                }
            }
            win.$(e).attr("style", "display:" + (isVisible ? "table-row" : "none"));
        });
        / Sort by Launch Time in Ascending Order /
        output = output.sort(function (a, b) { return (a[0] - b[0]); });
        for (var qq = 0; qq < output.length; qq++) { win.$("#combined_table").get(0).tBodies[0].appendChild(output[qq][2]); }
        / Clear existing messages and display version /

        srcHTML += `<h1>${target}</h1>`;
        srcHTML += "<br/>";
        console.log(output);
        if (output.length > 0) {
            srcHTML += "<div align=\"center\"><textarea wrap=\"off\" readonly=\"yes\" cols=\"80\" rows=\"" + (output.length + 1) + "\" style=\"width:95%;background-color:transparent;\" onfocus=\"this.select();\">";
            srcHTML += "Target: "+target+"\n\n";
            for (ii = 0; ii < output.length; ii++) {
                srcHTML += output[ii][1] + "\n";
            }
            srcHTML += "</textarea></div>";
        }
        else {
            srcHTML += "<span style=\"color:red;\">Impossible to reach on time</span>";
        }
        srcHTML += "<br/><br/><br/><hr>";
    }
    win.$("#snipe_output").html("");
    win.$("#snipe_output").append(win.$(srcHTML));
}
try {
    if (game_data.screen == 'overview_villages' && game_data.mode == 'combined') {
        var author = "dalesmckay@gmail.com";
        var minVer = "0.0";
        //var win=(window.frames.length>0)?window.main:window;
        var win = window;
        var ver = win.game_data.version.match(/[\d|\.]+/g);
        if (!ver || (parseFloat(ver[1]) < minVer)) {
            alert("This script requires v" + minVer + " or higher.\nYou are running: v" + ver[1]);
        }
        else if (win.$("#snipe_output").length <= 0) {
            var msPerSec = 1000;
            var secsPerMin = 60;
            var minsPerHour = 60;
            var hrsPerDay = 24;
            var msPerMin = msPerSec * secsPerMin;
            var msPerHour = msPerMin * minsPerHour;
            var msPerDay = msPerHour * hrsPerDay;
            var minsPerDay = hrsPerDay * minsPerHour;
            var version = 'v3.2';
            var unitConfig = fnCreateUnitConfig();
            // fnInjectOverviewBar();
            defaultDate = new Date();
            defaultDate.setTime(((Math.floor(defaultDate.getTime() / msPerDay) + 1) * minsPerDay + defaultDate.getTimezoneOffset()) * msPerMin);
            defaultDate = defaultDate.toString().replace(/\w+\s*/i, "").replace(/(\d*:\d*:\d*)(.*)/i, "$1");
            createMenu();
            addInput();
        }
    }
    else {
        UI.InfoMessage('Going to the combined overview...', 3000, 'success');
        window.location = game_data.link_base_pure + 'overview_villages&mode=combined';
    }
}
catch (objError) {
    var dbgMsg = "Error: " + String(objError.message || objError);
    alert(dbgMsg);
}
void (0);
