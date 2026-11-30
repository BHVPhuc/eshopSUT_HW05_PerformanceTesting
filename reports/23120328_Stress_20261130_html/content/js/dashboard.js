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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [1.0, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "01_Login"], "isController": true}, {"data": [1.0, 500, 1500, "Lockout_02_WrongPass2"], "isController": false}, {"data": [1.0, 500, 1500, "GET /api/products/5"], "isController": false}, {"data": [1.0, 500, 1500, "GET /api/products/4"], "isController": false}, {"data": [1.0, 500, 1500, "02_ProductDetail"], "isController": true}, {"data": [1.0, 500, 1500, "GET /api/products/3"], "isController": false}, {"data": [1.0, 500, 1500, "04_Checkout"], "isController": true}, {"data": [1.0, 500, 1500, "GET /api/products/2"], "isController": false}, {"data": [1.0, 500, 1500, "05_OrderHistory"], "isController": true}, {"data": [1.0, 500, 1500, "GET /api/products/1"], "isController": false}, {"data": [1.0, 500, 1500, "Lockout_03_VerifyLocked"], "isController": false}, {"data": [1.0, 500, 1500, "Lockout_01_WrongPass1"], "isController": false}, {"data": [1.0, 500, 1500, "POST /api/login"], "isController": false}, {"data": [1.0, 500, 1500, "POST /api/checkout"], "isController": false}, {"data": [1.0, 500, 1500, "03_AddToCart"], "isController": true}, {"data": [1.0, 500, 1500, "POST /api/cart"], "isController": false}, {"data": [1.0, 500, 1500, "GET /api/orders/my-orders"], "isController": false}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 57741, 0, 0.0, 5.78859042967734, 0, 220, 5.0, 13.0, 16.0, 26.0, 117.96468475536133, 147.51634780592346, 38.54159564060211], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["01_Login", 11603, 0, 0.0, 7.250021546151807, 2, 220, 5.0, 12.0, 15.0, 28.959999999999127, 23.711093718389126, 15.095479929074138, 6.066705619353468], "isController": true}, {"data": ["Lockout_02_WrongPass2", 10, 0, 0.0, 3.7, 2, 7, 3.0, 6.800000000000001, 7.0, 7.0, 0.18541867536898318, 0.0568568985018171, 0.04834647101906104], "isController": false}, {"data": ["GET /api/products/5", 2318, 0, 0.0, 4.560396893874026, 0, 123, 3.0, 10.0, 12.0, 19.0, 4.756325523082952, 2.16914455007787, 0.8732316390035109], "isController": false}, {"data": ["GET /api/products/4", 2316, 0, 0.0, 4.61701208981002, 0, 133, 3.0, 10.0, 12.0, 22.0, 4.749229993150938, 2.1380810809009594, 0.8719289440550549], "isController": false}, {"data": ["02_ProductDetail", 11574, 0, 0.0, 4.607741489545533, 0, 162, 3.0, 10.0, 12.0, 21.0, 23.68212668525934, 10.67070417125345, 4.3478904461218315], "isController": true}, {"data": ["GET /api/products/3", 2311, 0, 0.0, 4.5352661185633965, 0, 115, 3.0, 9.0, 13.0, 20.0, 4.735888650261488, 2.0719512844894012, 0.8694795568839451], "isController": false}, {"data": ["04_Checkout", 11513, 0, 0.0, 9.343264136193866, 2, 172, 8.0, 14.0, 18.0, 29.0, 23.644735436913145, 7.274343296636381, 10.160828000235153], "isController": true}, {"data": ["GET /api/products/2", 2310, 0, 0.0, 4.70216450216451, 0, 124, 3.0, 10.0, 13.0, 23.0, 4.757824664892609, 2.2302303116684103, 0.8735068720701274], "isController": false}, {"data": ["05_OrderHistory", 11474, 0, 0.0, 5.689036081575734, 1, 190, 4.0, 11.0, 14.0, 24.0, 23.604925064546325, 108.49299079314832, 8.14743651766152], "isController": true}, {"data": ["GET /api/products/1", 2319, 0, 0.0, 4.623975851660209, 0, 162, 3.0, 10.0, 13.0, 20.800000000000182, 4.754972319048595, 2.0942309725497235, 0.8729831992003281], "isController": false}, {"data": ["Lockout_03_VerifyLocked", 10, 0, 0.0, 3.5, 2, 6, 3.0, 5.9, 6.0, 6.0, 0.18538086498711603, 0.06191431232968133, 0.048155576256418815], "isController": false}, {"data": ["Lockout_01_WrongPass1", 10, 0, 0.0, 7.699999999999999, 3, 39, 4.0, 35.70000000000001, 39.0, 39.0, 0.18531215833070808, 0.05682423605062728, 0.04831869753349517], "isController": false}, {"data": ["POST /api/login", 11603, 0, 0.0, 7.250021546151807, 2, 220, 5.0, 12.0, 15.0, 28.959999999999127, 23.717297499494094, 15.099429517155846, 6.068292914909621], "isController": false}, {"data": ["POST /api/checkout", 11513, 0, 0.0, 9.343264136193866, 2, 172, 8.0, 14.0, 18.0, 29.0, 23.644783997206908, 7.274358236293809, 10.160848868000574], "isController": false}, {"data": ["03_AddToCart", 11546, 0, 0.0, 2.0602806166637815, 0, 89, 2.0, 3.0, 4.0, 8.0, 23.670458668951845, 6.796010594406096, 9.95465065905601], "isController": true}, {"data": ["POST /api/cart", 11546, 0, 0.0, 2.0602806166637815, 0, 89, 2.0, 3.0, 4.0, 8.0, 23.670458668951845, 6.796010594406096, 9.95465065905601], "isController": false}, {"data": ["GET /api/orders/my-orders", 11474, 0, 0.0, 5.689036081575734, 1, 190, 4.0, 11.0, 14.0, 24.0, 23.604973625957655, 108.49321399117746, 8.147453279037162], "isController": false}]}, function(index, item){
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
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 57741, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
