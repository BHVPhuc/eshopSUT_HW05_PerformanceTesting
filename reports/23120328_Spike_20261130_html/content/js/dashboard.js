/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 100.0, "KoPercent": 0.0};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [1.0, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "01_Login"], "isController": true}, {"data": [1.0, 500, 1500, "Lockout_02_WrongPass2"], "isController": false}, {"data": [1.0, 500, 1500, "GET /api/products/5"], "isController": false}, {"data": [1.0, 500, 1500, "GET /api/products/4"], "isController": false}, {"data": [1.0, 500, 1500, "02_ProductDetail"], "isController": true}, {"data": [1.0, 500, 1500, "GET /api/products/3"], "isController": false}, {"data": [1.0, 500, 1500, "GET /api/products/2"], "isController": false}, {"data": [1.0, 500, 1500, "04_Checkout"], "isController": true}, {"data": [1.0, 500, 1500, "05_OrderHistory"], "isController": true}, {"data": [1.0, 500, 1500, "GET /api/products/1"], "isController": false}, {"data": [1.0, 500, 1500, "Lockout_03_VerifyLocked"], "isController": false}, {"data": [1.0, 500, 1500, "Lockout_01_WrongPass1"], "isController": false}, {"data": [1.0, 500, 1500, "POST /api/login"], "isController": false}, {"data": [1.0, 500, 1500, "POST /api/checkout"], "isController": false}, {"data": [1.0, 500, 1500, "03_AddToCart"], "isController": true}, {"data": [1.0, 500, 1500, "POST /api/cart"], "isController": false}, {"data": [1.0, 500, 1500, "GET /api/orders/my-orders"], "isController": false}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 20240, 0, 0.0, 5.6125988142292265, 0, 59, 4.0, 11.0, 13.0, 20.0, 81.35963854453074, 56.63027337155106, 26.54519075825455], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["01_Login", 4107, 0, 0.0, 6.955198441684925, 2, 59, 6.0, 12.0, 14.0, 21.920000000000073, 16.621541226035966, 10.58173323301523, 4.252777149630295], "isController": true}, {"data": ["Lockout_02_WrongPass2", 10, 0, 0.0, 3.2, 2, 5, 3.0, 4.9, 5.0, 5.0, 0.18570446990659065, 0.05694453471745065, 0.04842098971197237], "isController": false}, {"data": ["GET /api/products/5", 806, 0, 0.0, 4.612903225806449, 1, 25, 3.0, 9.0, 12.0, 17.0, 3.3738106898731264, 1.538642179854248, 0.6194105563438943], "isController": false}, {"data": ["GET /api/products/4", 817, 0, 0.0, 4.680538555691553, 0, 25, 3.0, 10.0, 12.0, 17.819999999999936, 3.3523587557291687, 1.5092161976476044, 0.6154721153096521], "isController": false}, {"data": ["02_ProductDetail", 4065, 0, 0.0, 4.716605166051654, 0, 43, 3.0, 10.0, 12.0, 18.0, 16.44630372863801, 7.409923994004078, 3.0194385751796347], "isController": true}, {"data": ["GET /api/products/3", 816, 0, 0.0, 4.794117647058825, 1, 37, 3.0, 9.0, 11.149999999999977, 21.660000000000082, 3.338338113102568, 1.4605229244823736, 0.6128980129524246], "isController": false}, {"data": ["GET /api/products/2", 811, 0, 0.0, 4.79901356350185, 1, 43, 3.0, 10.0, 12.0, 18.879999999999995, 3.332100743662435, 1.5619222235917665, 0.6117528709067752], "isController": false}, {"data": ["04_Checkout", 4013, 0, 0.0, 9.097433341639666, 4, 38, 8.0, 14.0, 17.0, 21.0, 16.320969578656257, 5.016214083089312, 7.013460739232553], "isController": true}, {"data": ["05_OrderHistory", 3986, 0, 0.0, 5.111640742599098, 1, 43, 4.0, 10.0, 12.0, 18.13000000000011, 16.3620168053429, 29.716830587858613, 5.647372831088653], "isController": true}, {"data": ["GET /api/products/1", 815, 0, 0.0, 4.695705521472401, 1, 24, 3.0, 10.0, 12.0, 17.0, 3.352819453757832, 1.4766812242624825, 0.6155566965883519], "isController": false}, {"data": ["Lockout_03_VerifyLocked", 10, 0, 0.0, 3.1, 2, 4, 3.0, 4.0, 4.0, 4.0, 0.1856699901594905, 0.06201087561967359, 0.048230681037523905], "isController": false}, {"data": ["Lockout_01_WrongPass1", 10, 0, 0.0, 10.299999999999997, 3, 34, 5.0, 33.8, 34.0, 34.0, 0.18561484918793505, 0.056917053364269145, 0.04839762180974478], "isController": false}, {"data": ["POST /api/login", 4107, 0, 0.0, 6.955198441684925, 2, 59, 6.0, 12.0, 14.0, 21.920000000000073, 16.622012125529174, 10.582033020667229, 4.252897633680317], "isController": false}, {"data": ["POST /api/checkout", 4013, 0, 0.0, 9.097433341639666, 4, 38, 8.0, 14.0, 17.0, 21.0, 16.321035956710414, 5.016234484238183, 7.013489263265671], "isController": false}, {"data": ["03_AddToCart", 4039, 0, 0.0, 2.181728150532313, 0, 32, 2.0, 3.0, 4.0, 7.0, 16.44898939917816, 4.722659065779667, 6.9172968286112235], "isController": true}, {"data": ["POST /api/cart", 4039, 0, 0.0, 2.181728150532313, 0, 32, 2.0, 3.0, 4.0, 7.0, 16.449056388619645, 4.722678299076344, 6.917324999694558], "isController": false}, {"data": ["GET /api/orders/my-orders", 3986, 0, 0.0, 5.111640742599098, 1, 43, 4.0, 10.0, 12.0, 18.13000000000011, 16.36208396959099, 29.716952572122885, 5.647396012922188], "isController": false}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": []}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 20240, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
